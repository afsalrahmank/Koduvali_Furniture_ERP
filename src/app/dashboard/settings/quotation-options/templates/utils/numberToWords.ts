export function numberToWords(num: number): string {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"
  ];

  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
  ];

  function convertHundreds(n: number): string {
    let result = "";
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + " ";
      n %= 10;
    }
    if (n > 0) {
      result += ones[n] + " ";
    }
    return result.trim();
  }

  if (num === 0) return "Zero Only";

  // Handle decimal part (paise)
  const wholePart = Math.floor(num);
  const decimalPart = Math.round((num - wholePart) * 100);

  let words = "";
  let remaining = wholePart;

  // Convert whole part using Indian numbering system
  if (remaining >= 10000000) {
    words += convertHundreds(Math.floor(remaining / 10000000)) + " Crore ";
    remaining %= 10000000;
  }
  if (remaining >= 100000) {
    words += convertHundreds(Math.floor(remaining / 100000)) + " Lakh ";
    remaining %= 100000;
  }
  if (remaining >= 1000) {
    words += convertHundreds(Math.floor(remaining / 1000)) + " Thousand ";
    remaining %= 1000;
  }
  if (remaining > 0) {
    words += convertHundreds(remaining);
  }

  words = words.trim();

  // Add "Rupees" and handle paise
  if (decimalPart > 0) {
    words += " Rupees and " + convertHundreds(decimalPart) + " Paise Only";
  } else {
    words += " Rupees Only";
  }

  return words;
}

