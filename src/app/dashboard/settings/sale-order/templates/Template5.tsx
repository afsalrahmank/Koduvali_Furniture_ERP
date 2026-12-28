"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { Template5 as InvoiceOptionsTemplate5 } from "@/app/dashboard/settings/invoice-options/templates/Template5";
import { InvoiceTemplateProps as InvoiceOptionsTemplateProps } from "@/app/dashboard/settings/invoice-options/templates/types";

export const Template5: React.FC<InvoiceTemplateProps> = (props) => {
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

  return <InvoiceOptionsTemplate5 {...mappedProps} />;
};

