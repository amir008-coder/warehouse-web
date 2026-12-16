"use client";

export default function PrintButton() {
  return <button type="button" className="btn-primary voucher-print" onClick={() => window.print()}>چاپ / ذخیره PDF</button>;
}
