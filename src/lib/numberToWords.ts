/**
 * Converts a numeric amount to English words (Nepalese Rupee standard).
 * E.g. 1627 -> "One Thousand Six Hundred and Twenty-Seven Rupees Only"
 */
export function numberToWords(amount: number): string {
  if (amount === 0) return "Zero Rupees Only";
  if (!amount || isNaN(amount)) return "Zero Rupees Only";

  const rounded = Math.round(Math.abs(amount));

  const units = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convertTwoDigits(n: number): string {
    if (n < 20) return units[n];
    const ten = Math.floor(n / 10);
    const unit = n % 10;
    return `${tens[ten]}${unit > 0 ? "-" + units[unit] : ""}`;
  }

  function convertChunk(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    let str = "";
    if (hundred > 0) {
      str += `${units[hundred]} Hundred`;
      if (rest > 0) {
        str += ` and ${convertTwoDigits(rest)}`;
      }
    } else if (rest > 0) {
      str += convertTwoDigits(rest);
    }
    return str;
  }

  // South Asian numbering system: Crores (10,000,000), Lakhs (100,000), Thousands (1,000), Hundreds (100)
  const crore = Math.floor(rounded / 10000000);
  let rem = rounded % 10000000;

  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;

  const thousand = Math.floor(rem / 1000);
  const remainder = rem % 1000;

  const parts: string[] = [];

  if (crore > 0) {
    parts.push(`${convertChunk(crore)} Crore`);
  }
  if (lakh > 0) {
    parts.push(`${convertTwoDigits(lakh)} Lakh`);
  }
  if (thousand > 0) {
    parts.push(`${convertTwoDigits(thousand)} Thousand`);
  }

  if (remainder > 0) {
    const hundred = Math.floor(remainder / 100);
    const rest = remainder % 100;
    if (hundred > 0) {
      if (rest > 0) {
        parts.push(`${units[hundred]} Hundred and ${convertTwoDigits(rest)}`);
      } else {
        parts.push(`${units[hundred]} Hundred`);
      }
    } else if (rest > 0) {
      if (parts.length > 0) {
        parts.push(`and ${convertTwoDigits(rest)}`);
      } else {
        parts.push(convertTwoDigits(rest));
      }
    }
  }

  const result = parts.join(" ");
  return `${result} Rupees Only`;
}
