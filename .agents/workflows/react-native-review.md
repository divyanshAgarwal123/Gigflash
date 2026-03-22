---
description: Reviews all React Native screens and components for inline styles, missing states, accessibility issues, and performance anti-patterns.
---

## React Native Component Review

You are a senior React Native engineer. Review every file inside `/mobile/src/screens` and `/mobile/src/components`.

### Step 1 — No Inline Styles
- Every style must use `StyleSheet.create()`
- Flag any component using inline style objects like `style={{ color: 'red' }}`

### Step 2 — Loading & Error States
- Every screen that makes an API call or uses a real-time socket must handle three states: loading, error, and success
- Flag any screen missing a loading spinner or error message display

### Step 3 — Navigation
- All navigation must use React Navigation's typed navigation props
- Flag any direct manipulation of the navigation stack

### Step 4 — Performance
- Flag any component using `useEffect` with a missing or incorrect dependency array
- Flag any FlatList missing `keyExtractor` or `getItemLayout`
- Flag any component re-rendering unnecessarily (missing `React.memo` or `useCallback` on handlers)

### Step 5 — Accessibility
- Every touchable element must have an `accessibilityLabel` prop
- Every image must have an `accessibilityRole` or `alt` equivalent

### Final Report
Output component name, file path, and list of issues for each flagged component.