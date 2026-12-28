"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { Template4 as InvoiceOptionsTemplate4 } from "@/app/dashboard/settings/invoice-options/templates/Template4";
import { InvoiceTemplateProps as InvoiceOptionsTemplateProps } from "@/app/dashboard/settings/invoice-options/templates/types";

export const Template4: React.FC<InvoiceTemplateProps> = (props) => {
  const mappedProps: InvoiceOptionsTemplateProps = {
    ...props,
    primaryColor: props.primaryColor,
    paperSize: props.paperSize,
    orientation: props.orientation,
    invoiceTextSize: props.invoiceTextSize,
    visibleColumns: props.visibleColumns,
    companyNameTextSize: "medium",
    gstType: "inState",
  };

  return <InvoiceOptionsTemplate4 {...mappedProps} />;
};

