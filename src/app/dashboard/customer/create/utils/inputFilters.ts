/**
 * Input filter functions to prevent invalid characters from being typed
 */

/**
 * Filters input to allow only digits (0-9)
 */
export function filterDigits(value: string, maxLength?: number): string {
  const digitsOnly = value.replace(/\D/g, '');
  return maxLength ? digitsOnly.slice(0, maxLength) : digitsOnly;
}

/**
 * Filters input to allow only alphanumeric characters (A-Z, a-z, 0-9)
 */
export function filterAlphanumeric(value: string, maxLength?: number, uppercase = false): string {
  let filtered = value.replace(/[^A-Za-z0-9]/g, '');
  if (uppercase) {
    filtered = filtered.toUpperCase();
  }
  return maxLength ? filtered.slice(0, maxLength) : filtered;
}

/**
 * Filters input to allow letters, spaces, and common punctuation (apostrophes, hyphens, periods)
 */
export function filterTextWithPunctuation(value: string): string {
  return value.replace(/[^a-zA-Z\s'\-.]/g, '');
}

/**
 * Filters input to allow only letters and spaces
 */
export function filterLettersAndSpaces(value: string): string {
  return value.replace(/[^a-zA-Z\s]/g, '');
}

/**
 * Filters input to allow numbers and a single decimal point
 */
export function filterNumericWithDecimal(value: string): string {
  // Remove any characters that are not digits or decimal point
  let filtered = value.replace(/[^\d.]/g, '');
  
  // Ensure only one decimal point
  const parts = filtered.split('.');
  if (parts.length > 2) {
    filtered = parts[0] + '.' + parts.slice(1).join('');
  }
  
  return filtered;
}

/**
 * Filters input for UPI ID (alphanumeric + @ and .)
 */
export function filterUpiId(value: string): string {
  // Allow alphanumeric, @, ., _, and -
  return value.replace(/[^a-zA-Z0-9@._-]/g, '');
}

/**
 * Filters input for email (alphanumeric + @, ., _, -, +)
 */
export function filterEmail(value: string): string {
  // Allow alphanumeric, @, ., _, -, and +
  return value.replace(/[^a-zA-Z0-9@._+-]/g, '');
}

/**
 * Filters input for customer ID (alphanumeric + hyphens and underscores)
 */
export function filterCustomerId(value: string): string {
  return value.replace(/[^A-Za-z0-9\-_]/g, '');
}

/**
 * Filters input for building number (alphanumeric + common address characters)
 */
export function filterBuildingNumber(value: string): string {
  return value.replace(/[^A-Za-z0-9\s\-/]/g, '');
}

