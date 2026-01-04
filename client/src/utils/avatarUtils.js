/**
 * Avatar utility functions for generating user initials
 */

/**
 * Generates initials from a full name
 * Examples:
 * - "Hargun Vohra" -> "HV"
 * - "John Smith" -> "JS"
 * - "Mary Jane Watson" -> "MW" (first and last)
 * - "SingleName" -> "S"
 * - "" -> "U" (default)
 * 
 * @param {string} fullName - The full name of the user
 * @param {string} fallbackName - Fallback name if fullName is empty
 * @returns {string} The initials (1-2 characters)
 */
export const generateInitials = (fullName, fallbackName = 'User') => {
  // Use fullName or fallback to fallbackName
  const name = fullName?.trim() || fallbackName?.trim() || 'User';
  
  // Split the name into words and filter out empty strings
  const words = name.split(/\s+/).filter(word => word.length > 0);
  
  if (words.length === 0) {
    return 'U';
  } else if (words.length === 1) {
    // Single word - take first character
    return words[0].charAt(0).toUpperCase();
  } else {
    // Multiple words - take first character of first and last word
    const firstInitial = words[0].charAt(0).toUpperCase();
    const lastInitial = words[words.length - 1].charAt(0).toUpperCase();
    return firstInitial + lastInitial;
  }
};

/**
 * Generates a consistent background color based on the initials
 * This creates a unique color for each set of initials
 * 
 * @param {string} initials - The initials to generate color for
 * @returns {string} A hex color code
 */
export const generateAvatarColor = (initials) => {
  // Predefined color palette for avatars
  const colors = [
    '#E85D2E', // Orange (brand color)
    '#00BCD4', // Cyan
    '#4CAF50', // Green
    '#FF9800', // Orange
    '#9C27B0', // Purple
    '#F44336', // Red
    '#2196F3', // Blue
    '#795548', // Brown
    '#607D8B', // Blue Grey
    '#FF5722', // Deep Orange
  ];
  
  // Generate a hash from the initials to pick a consistent color
  let hash = 0;
  for (let i = 0; i < initials.length; i++) {
    hash = initials.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  // Use the hash to pick a color from the palette
  const colorIndex = Math.abs(hash) % colors.length;
  return colors[colorIndex];
};

/**
 * Complete avatar props generator
 * Returns all the props needed for an Avatar component
 * 
 * @param {string} fullName - The full name of the user
 * @param {string} fallbackName - Fallback name if fullName is empty
 * @returns {object} Avatar props with initials and backgroundColor
 */
export const generateAvatarProps = (fullName, fallbackName = 'User') => {
  const initials = generateInitials(fullName, fallbackName);
  const backgroundColor = generateAvatarColor(initials);
  
  return {
    children: initials,
    sx: {
      backgroundColor,
      color: 'white',
      fontWeight: 'bold',
    }
  };
};