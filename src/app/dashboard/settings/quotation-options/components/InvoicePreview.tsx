"use client";

import React from "react";
import { templateRegistry } from "../templates";
import { InvoiceTemplateProps, TemplateId } from "../templates/types";

interface InvoicePreviewProps {
  templateId: TemplateId;
  orientation: "portrait" | "landscape";
  settings: InvoiceTemplateProps;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  templateId,
  orientation,
  settings,
}) => {
  const TemplateComponent = templateRegistry[templateId];

  if (!TemplateComponent) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Template not found
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div
        className="preview-content w-full h-full"
        style={{
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          className="flex-1"
          style={{
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <TemplateComponent {...settings} orientation={orientation} />
        </div>
      </div>
    </div>
  );
};

