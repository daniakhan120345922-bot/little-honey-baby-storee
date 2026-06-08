/**
 * Currency utility functions for Pakistani Rupees (PKR)
 */

/**
 * Format a number as Pakistani Rupees
 * @param amount - The amount to format
 * @returns Formatted currency string (e.g., "Rs. 1,500.00")
 */
export const formatCurrency = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return 'Rs. 0.00';
  }
  
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numAmount).replace('PKR', 'Rs.');
};

/**
 * Format a number as Pakistani Rupees without currency symbol
 * @param amount - The amount to format
 * @returns Formatted number string (e.g., "1,500.00")
 */
export const formatNumber = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return '0.00';
  }
  
  return new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numAmount);
};

/**
 * Parse a currency string back to a number
 * @param currencyString - The currency string to parse
 * @returns The numeric value
 */
export const parseCurrency = (currencyString: string): number => {
  // Remove currency symbols and commas, then parse
  const cleaned = currencyString.replace(/[Rs.\s,]/g, '');
  return parseFloat(cleaned) || 0;
};
