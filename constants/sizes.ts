/**
 * Size and spacing constants
 * Accessibility requirements: Touch targets ≥ 44×44 dp
 */

// Base spacing scale (4px base)
export const SPACING = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
} as const;

// Touch target sizes (accessibility requirement)
export const TOUCH_TARGETS = {
    minimum: 44,  // Minimum per accessibility guidelines
    standard: 48,
    large: 56,
} as const;

// Border radius
export const BORDER_RADIUS = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
} as const;

// Icon sizes
export const ICON_SIZES = {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 32,
    xl: 48,
} as const;

// Font sizes
export const FONT_SIZES = {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 24,
    xxxl: 32,
    display: 48,
} as const;

// Line heights
export const LINE_HEIGHTS = {
    tight: 1.2,
    normal: 1.5,
    loose: 1.75,
} as const;

// Avatar sizes
export const AVATAR_SIZES = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 72,
} as const;

// Card dimensions
export const CARD = {
    minHeight: 72,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
} as const;

// Screen padding
export const SCREEN_PADDING = {
    horizontal: SPACING.lg,
    vertical: SPACING.lg,
} as const;

// Consolidated SIZES object for convenience
export const SIZES = {
    // Spacing
    SPACING_XS: SPACING.xs,
    SPACING_SM: SPACING.sm,
    SPACING_MD: SPACING.md,
    SPACING_LG: SPACING.lg,
    SPACING_XL: SPACING.xl,
    SPACING_XXL: SPACING.xxl,

    // Font sizes
    FONT_SIZE_XS: FONT_SIZES.xs,
    FONT_SIZE_SM: FONT_SIZES.sm,
    FONT_SIZE_MD: FONT_SIZES.md,
    FONT_SIZE_LG: FONT_SIZES.lg,
    FONT_SIZE_XL: FONT_SIZES.xl,
    FONT_SIZE_XXL: FONT_SIZES.xxl,

    // Touch targets
    TOUCH_TARGET_MIN: TOUCH_TARGETS.minimum,

    // Card
    CARD_PADDING: CARD.padding,
    CARD_RADIUS: CARD.borderRadius,
} as const;

