"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";

export const Template3: React.FC<InvoiceTemplateProps> = (props) => {
  const isPortrait = props.orientation === "portrait";
  
  return (
    <div className={`invoice-template template3 ${isPortrait ? "portrait" : "landscape"} bg-white p-6`}>
      <p className="text-center text-gray-500">Template 3 - Coming Soon</p>
      <p className="text-center text-sm text-gray-400 mt-2">
        {isPortrait ? "Portrait" : "Landscape"} View
      </p>
    </div>
  );
};




