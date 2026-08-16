"use client";

import { useState } from "react";
import ItemBatchForm from "@/components/item-batch-form";
import ServiceForm from "@/components/service-form";

export default function NewListingPage() {
  const [type, setType] = useState<"item" | "service">("item");

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-6">New listing</h1>

      <div className="flex gap-4 text-sm mb-6">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            checked={type === "item"}
            onChange={() => setType("item")}
          />
          Item{type === "item" ? " (up to 5 at a time)" : ""}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            checked={type === "service"}
            onChange={() => setType("service")}
          />
          Service
        </label>
      </div>

      {type === "item" ? <ItemBatchForm /> : <ServiceForm />}
    </div>
  );
}
