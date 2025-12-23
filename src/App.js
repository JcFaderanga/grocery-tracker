import React, { useState, useRef, useEffect } from "react";
import Quagga from "quagga";

const BarcodeScannerApp = () => {
  const [scannedCode, setScannedCode] = useState("");
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const scannerRef = useRef(null);

  const fetchProductData = async (barcode) => {
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
      );
      const result = await res.json();

      if (result.status === 1) {
        setProduct(result.product);
        setError("");
      } else {
        setProduct(null);
        setError("Item not found");
      }
    } catch (err) {
      setProduct(null);
      setError("Fetch error");
    }
  };

  useEffect(() => {
    Quagga.init(
      {
        inputStream: {
          type: "LiveStream",
          target: scannerRef.current,
          constraints: {
            facingMode: "environment",
          },
        },
        decoder: {
          readers: [
            "ean_reader",
            "ean_8_reader",
            "code_128_reader",
            "upc_reader",
            "upc_e_reader",
          ],
        },
      },
      (err) => {
        if (!err) Quagga.start();
      }
    );

    Quagga.onDetected((data) => {
      const code = data.codeResult.code;
      if (code && code !== scannedCode) {
        setScannedCode(code);
        fetchProductData(code);
      }
    });

    return () => {
      Quagga.stop();
      Quagga.offDetected();
    };
  }, [scannedCode]);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      Quagga.decodeSingle(
        {
          src: reader.result,
          numOfWorkers: 0,
          decoder: {
            readers: [
              "ean_reader",
              "ean_8_reader",
              "code_128_reader",
              "upc_reader",
              "upc_e_reader",
            ],
          },
        },
        (result) => {
          if (result?.codeResult) {
            const code = result.codeResult.code;
            setScannedCode(code);
            fetchProductData(code);
          } else {
            setProduct(null);
            setError("Item not found");
          }
        }
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Barcode Scanner</h2>

      {/* CAMERA + PRODUCT IMAGE */}
      <div style={{ display: "flex", gap: "16px" }}>
        {/* Camera */}
        <div
          ref={scannerRef}
          style={{
            width: "300px",
            height: "300px",
            border: "1px solid black",
            overflow: "hidden",
          }}
        />

        
      </div>

      {/* File Upload */}
      <div className="mt-4">
        <input type="file" accept="image/*" onChange={handleFileUpload} />
      </div>

      {/* Info */}
      <div className="mt-4">
        {error && <p style={{ color: "red" }}>{error}</p>}
        {/* Product Image */}
        <div
          style={{
            width: "80px",
            height: "80px",
            border: "1px solid black",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f5f5f5",
          }}
        >
          {product?.image_front_url ? (
            <img
              src={product.image_front_url}
              alt={product.product_name}
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
              }}
            />
          ) : (
            <span>No product image</span>
          )}
        </div>
        <p><strong>Barcode:</strong> {scannedCode || "-"}</p>
        <p><strong>Name:</strong> {product?.product_name || "-"}</p>
        <p><strong>Categories:</strong> {product?.categories || "-"}</p>
        <p><strong>Quantity:</strong> {product?.quantity || "-"}</p>
      </div>
    </div>
  );
};

export default BarcodeScannerApp;
