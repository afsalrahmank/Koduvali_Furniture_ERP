"use client";

import React from "react";
import { templateRegistry } from "../templates";
import { InvoiceTemplateProps, TemplateId } from "../templates/types";

interface InvoicePreviewProps {
  templateId: TemplateId;
  orientation: "portrait" | "landscape";
  settings: InvoiceTemplateProps;
  scale?: number;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  templateId,
  orientation,
  settings,
  scale = 0.55,
}) => {
  const TemplateComponent = templateRegistry[templateId];
  const isThermal = settings.paperType === "thermal";

  if (!TemplateComponent) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Template not found
      </div>
    );
  }

  // For thermal: render at native mm width with no CSS transform scaling.
  // The browser interprets mm units correctly, so the receipt will display
  // at the correct proportional size inside the scrollable container.
  if (isThermal) {
    return (
      <div
        className="w-full h-full overflow-auto"
        style={{ padding: "16px", display: "flex", justifyContent: "center" }}
      >
        <TemplateComponent {...settings} orientation={orientation} />
      </div>
    );
  }

  // For regular paper: use the existing scale-transform approach.
  return (
    <div className="w-full h-full overflow-auto">
      <div
        className="preview-content"
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "10px",
        }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top center",
            width: `${100 / scale}%`,
            height: `${100 / scale}%`,
          }}
        >
          <TemplateComponent {...settings} orientation={orientation} />
        </div>
      </div>
    </div>
  );
};
