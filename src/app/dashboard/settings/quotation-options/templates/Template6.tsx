"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { Template6 as InvoiceOptionsTemplate6 } from "@/app/dashboard/settings/invoice-options/templates/Template6";
import { InvoiceTemplateProps as InvoiceOptionsTemplateProps } from "@/app/dashboard/settings/invoice-options/templates/types";

export const Template6: React.FC<InvoiceTemplateProps> = (props) => {
  const mappedProps: InvoiceOptionsTemplateProps = {
    ...props,
    primaryColor: props.primaryColor,
    paperSize: props.paperSize || "A5",
    orientation: props.orientation,
    invoiceTextSize: props.invoiceTextSize,
    visibleColumns: props.visibleColumns,
    companyNameTextSize: "medium",
    gstType: "inState",
  };

  return <InvoiceOptionsTemplate6 {...mappedProps} />;
};
