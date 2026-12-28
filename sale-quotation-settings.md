/settings/sales-quotation
PUT

/settings/sale/quotation
GET

{
"salesQuotationEnableType": true,
"salesQuotationDefaultType": "type1",
"salesQuotationCustomTypeNames": {
"type1": "Silks",
"type2": "Saree",
"type3": "Cotton",
"type4": "Linen",
"type5": "Wool"
},
"salesQuotationEnableReference": true,
"salesQuotationEnableSalesman": true,
"salesQuotationTaxInclusive": true,
"salesQuotationShowBeforeTax": true,
"salesQuotationEnableBeforeTaxDiscount1": true,
"salesQuotationEnableBeforeTaxDiscount2": true,
"salesQuotationEnableBeforeTaxAdjustment": true,
"salesQuotationEnableBeforeTaxAddition": true,
"salesQuotationGstType": "state",
"salesQuotationGstPercent": "18.00",
"salesQuotationEstimatePercent": "100.00",
"salesQuotationShowAfterTax": true,
"salesQuotationEnableAfterTaxDiscount1": true,
"salesQuotationEnableAfterTaxDiscount2": true,
"salesQuotationEnableAfterTaxAdjustment": true,
"salesQuotationEnableAfterTaxAddition": true,
"salesQuotationEnableFreightAmount": true,
"salesQuotationEnableSaleNote": true,
"salesQuotationItemColumnVisibility": {
"columnOrder": {
"1": "barcode",
"2": "hsnCode",
"3": "mrp",
"4": "discountAmount",
"5": "discountPercent",
"6": "adjustment",
"7": "rateAfterDiscountAdjustment",
"8": "taxAmount",
"9": "profitAmount",
"10": "estimatePercent",
"11": "estimateAmount",
"12": "manufactureDate",
"13": "expiryDate"
},
"columnVisibility": {
"barcode": true,
"hsnCode": true,
"mrp": false,
"discountAmount": true,
"discountPercent": true,
"adjustment": true,
"rateAfterDiscountAdjustment": false,
"taxAmount": false,
"profitAmount": false,
"estimatePercent": false,
"estimateAmount": false,
"manufactureDate": false,
"expiryDate": false
}
},
"salesQuotationPaymentMethodEnableUPI": true,
"salesQuotationPaymentMethodEnableCard": true,
"salesQuotationPaymentMethodEnableCash": true,
"salesQuotationPaymentMethodEnableCheque": true,
"salesQuotationPaymentMethodEnableBNPL": true,
"salesQuotationPaymentMethodCustomMethods": [
"Credit Card",
"Debit Card",
"Wallet",
"Bank Transfer"
],
"salesQuotationTemplate": "template1",
"salesQuotationPrimaryColor": "#E11D48",
"salesQuotationPaperType": "regular",
"salesQuotationExtraSpaceTop": 0,
"salesQuotationEndingNote": "Thank you for your business!",
"salesQuotationPrintTableColumns": {
"itemName": true,
"qty": true,
"rate": true,
"totalAmount": true
},
"saleQuotationPrintCompanyName": "why",
"saleQuotationShowCompanyName": true,
"saleQuotationPrintCompanyLogo": "string",
"saleQuotationShowCompanyLogo": true,
"saleQuotationPrintCompanyAddress": "string",
"saleQuotationShowCompanyAddress": true,
"saleQuotationPrintCompanyEmail": "string",
"saleQuotationShowCompanyEmail": true,
"saleQuotationPrintCompanyPhone": "string",
"saleQuotationShowCompanyPhone": true,
"saleQuotationPrintCompanyGstNumber": "string",
"saleQuotationShowCompanyGstNumber": true
}
