"use client";

import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { templateRegistry } from '@/app/dashboard/settings/invoice-options/templates';
import { InvoiceTemplateProps, TemplateId } from '@/app/dashboard/settings/invoice-options/templates/types';

export type InvoiceTemplateKind = TemplateId;

export function printSaleInvoice(
  template: InvoiceTemplateKind,
  props: InvoiceTemplateProps,
  onPrintComplete?: () => void
): void {
  let TemplateComponent = templateRegistry[template as TemplateId];

  if (!TemplateComponent) {
    console.error(`Template ${template} not found, falling back to template1`);
    TemplateComponent = templateRegistry['template1'];
    if (!TemplateComponent) {
      console.error('Fallback template1 also not found');
      onPrintComplete?.();
      return;
    }
  }

  const html = renderToString(<TemplateComponent {...props} />);
  // Shown the same way under every template
  const vehicle = props.vehicleNumber
    ? renderToStaticMarkup(<div style={{ padding: '8px 0', textAlign: 'center', fontSize: 12 }}>Vehicle No: <b>{props.vehicleNumber}</b></div>)
    : '';
  const pageMargin = (template === 'template5' || template === 'template6') ? '0mm' : '10mm';
  const template5PageSizeCss = (template === 'template5' || template === 'template6')
    ? `
      html, body {
        width: 100%;
        height: 100%;
      }
      body {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      #invoice-root {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: visible;
      }
    `
    : '';

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    onPrintComplete?.();
    return;
  }

  // Store callback reference for the iframe to access
  const callbackId = `printCallback_${Date.now()}`;
  (window as unknown as Record<string, () => void>)[callbackId] = () => {
    try {
      document.body.removeChild(iframe);
    } catch {
      // Iframe might already be removed
    }
    delete (window as unknown as Record<string, () => void>)[callbackId];
    onPrintComplete?.();
  };

  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
  <head>
    <title>Invoice ${props.invoiceNumber ?? ''}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      * { box-sizing: border-box; }
      body { 
        margin: 0; 
        padding: 0; 
        font-family: 'DM Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
        ${props.extraSpaceTop ? `padding-top: ${props.extraSpaceTop}px;` : ''}
      }
      @page { 
        size: ${props.paperSize || 'A4'} ${props.orientation || 'portrait'}; 
        margin: ${pageMargin}; 
      }
      @media print {
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
      ${template5PageSizeCss}
    </style>
  </head>
  <body>
    <div id="invoice-root">${html}</div>
    ${vehicle}
    <script>
      // Wait for Tailwind to process the classes
      setTimeout(function() {
        window.print();
        window.onafterprint = function() {
          // Call the parent's callback
          if (window.parent && window.parent['${callbackId}']) {
            window.parent['${callbackId}']();
          }
        };
        // Fallback: if onafterprint doesn't fire (some browsers), call after delay
        setTimeout(function() {
          if (window.parent && window.parent['${callbackId}']) {
            window.parent['${callbackId}']();
          }
        }, 2000);
      }, 500);
    </script>
  </body>
</html>`);
  doc.close();
}
