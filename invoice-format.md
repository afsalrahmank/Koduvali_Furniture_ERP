/sales/invoice-number-settings
GET & PUT

request body
{
"prefix": "INV",
"suffix": "",
"totalLength": 13,
"startNumber": 1,
"padWith": "0"
}

response
{
"id": "123e4567-e89b-12d3-a456-426614174000",
"storeId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
"prefix": "INV",
"suffix": "",
"totalLength": 13,
"startNumber": "1",
"currentNumber": "1",
"padWith": "0",
"isActive": true
}
