# Multi-Page Refactor Checklist

This document provides a comprehensive, step-by-step plan for refactoring the IES Tool from a single-page/tabbed application into a true multi-page app. Each checklist item should be marked as complete (`[x]`) by the agent when finished. The plan is designed for another AI agent or developer to follow, with fine-grained steps and explicit instructions.

---

## 1. **Preparation and Analysis**

- [ ] **Backup the current project.**
- [ ] **Review the current codebase:**
  - [ ] Identify all tab sections in `public/index.html` and their corresponding logic in JS modules.
  - [ ] List all shared UI elements (header, hamburger menu, modals, etc.).
  - [ ] Document all global state dependencies (see `globals.js`, `state` object).
  - [ ] Map which JS modules are used by each tab.

---

## 2. **Define Target Page Structure**

- [ ] **List all required pages (one per tab):**
  - [ ] IES File Viewer
  - [ ] IES File Compliance Checker
  - [ ] Control of Glare & UWL LTP's
  - [ ] Category P LTP's
  - [ ] Methodology (with nested tabs if needed)
- [ ] **List shared components:**
  - [ ] Hamburger menu/sidebar
  - [ ] Header (title, logo, utility buttons)
  - [ ] Modals (User Guide, Licence, LR/LP info, etc.)
  - [ ] Utility buttons (dark mode, etc.)

---

## 3. **Design Shared Layout and Hamburger Menu**

- [ ] **Design a hamburger menu for navigation:**
  - [ ] Sketch or mock up the menu (vertical sidebar or drawer).
  - [ ] Decide on implementation: HTML include, JS component, or duplicate in each page.
- [ ] **Create a shared layout template:**
  - [ ] Header with logo and utility buttons.
  - [ ] Hamburger menu for navigation.
  - [ ] Main content area for page-specific content.
  - [ ] Footer (if needed).
- [ ] **Implement the hamburger menu:**
  - [ ] Add navigation links for each page.
  - [ ] Ensure menu is accessible and works on mobile (use `flex` or `grid` as needed).
  - [ ] Add ARIA attributes for accessibility.

---

## 4. **Split Single Page into Multiple Pages**

- [ ] **Create a new HTML file for each tab/page:**
  - [ ] Copy relevant tab content from `index.html` to each new file.
  - [ ] Remove unrelated tab content from each page.
  - [ ] Ensure each page includes the shared layout and hamburger menu.
- [ ] **Move shared elements to each page:**
  - [ ] Header, modals, and utility buttons.
  - [ ] Hamburger menu/sidebar.
- [ ] **Update all `<script>` and `<link>` tags:**
  - [ ] Ensure each page loads only the JS and CSS it needs.
  - [ ] Use relative paths for assets.

---

## 5. **Refactor JavaScript Modules**

- [ ] **Modularize scripts:**
  - [ ] Move tab-specific logic into separate JS files if not already modular.
  - [ ] Ensure each page loads only the JS modules it needs.
- [ ] **Remove tab-switching logic:**
  - [ ] Delete or comment out `openTab`, `openNestedTab`, and related tab-switching code in `ui.js` and `main.js`.
  - [ ] Remove tab button event listeners.
- [ ] **Update event listeners:**
  - [ ] Attach event listeners after DOMContentLoaded for each page.
  - [ ] Ensure all UI controls (dropdowns, buttons) work on their respective pages.
- [ ] **Refactor global state usage:**
  - [ ] Replace direct references to global `state` with per-page state restoration (see next section).

---

## 6. **Implement Routing and Navigation**

- [ ] **Replace tab buttons with hamburger menu links:**
  - [ ] Each menu item should link to its respective HTML page.
  - [ ] Use anchor tags (`<a href="ies-viewer.html">IES File Viewer</a>`) or JS navigation.
- [ ] **Ensure navigation updates the browser URL.**
- [ ] **Test navigation on all supported browsers and devices.**

---

## 7. **State Management and Persistence**

- [ ] **Persist state between pages:**
  - [ ] Use `localStorage`, `sessionStorage`, or URL query parameters to store user data and selections.
  - [ ] On each page load, restore state from storage.
  - [ ] Update state in storage whenever user makes changes.
- [ ] **Refactor global state:**
  - [ ] Move from a single in-memory `state` object to a pattern that can restore state on each page load.
  - [ ] Ensure all calculations and UI updates use the restored state.
- [ ] **Test state persistence:**
  - [ ] Change a value on one page, navigate away, and verify the value persists when returning.

---

## 8. **Update File Operations**

- [ ] **Ensure file input/output logic works from any page:**
  - [ ] Update API calls to work across pages (if using Express backend, endpoints remain the same).
  - [ ] Refactor file input elements and event listeners to be per-page.
- [ ] **Test file operations:**
  - [ ] Load, save, and delete files from each page.
  - [ ] Ensure file list updates correctly.

---

## 9. **Refactor and Organize CSS**

- [ ] **Move shared CSS to a common file (e.g., `styles.css`).**
- [ ] **Add page-specific CSS overrides as needed.**
- [ ] **Test styles on all pages for consistency:**
  - [ ] Table layouts, form controls, dark mode, etc.
  - [ ] Hamburger menu and header appearance.

---

## 10. **Update and Test Modals and Utility Buttons**

- [ ] **Ensure all modals (User Guide, Licence, LR/LP info, etc.) are available on each page.**
- [ ] **Test modal open/close functionality on every page.**
- [ ] **Test dark mode and other utility buttons on every page.**

---

## 11. **Testing and Validation**

- [ ] **Test all workflows and features on each page:**
  - [ ] IES file loading, editing, and saving.
  - [ ] Compliance calculations and table updates.
  - [ ] Navigation between pages.
  - [ ] State persistence.
- [ ] **Check navigation and layout on different devices and browsers.**
- [ ] **Verify accessibility (keyboard navigation, ARIA labels, etc.).**

---

## 12. **Documentation and Cleanup**

- [ ] **Update project documentation:**
  - [ ] Describe new multi-page structure.
  - [ ] Update developer and user guides.
- [ ] **Remove obsolete code and files:**
  - [ ] Delete unused tab logic, old scripts, and redundant HTML.
- [ ] **Final code review and cleanup.**

---

## 13. **(Optional) Advanced Improvements**

- [ ] **Consider using a templating engine or JS includes for shared layout.**
- [ ] **Implement a client-side router for SPA-like navigation (if desired).**
- [ ] **Add automated tests for navigation and state persistence.**

---

**Instructions:**  
Mark each checklist item as `[x]` when complete.  
If any issues arise, document them in an issues log for follow-up.

---

**References:**  
- [refactoring-plan.md](planning/refactoring-plan.md)  
- [refactoring-plan-expanded.md](planning/refactoring-plan-expanded.md)  
- [functional-guide.md](planning/functional-guide.md)  
- [duplicate-ui-elements-plan.md](planning/duplicate-ui-elements-plan.md)  
- [ui-elements-update-plan.md](planning/ui-elements-update-plan.md)  
- [alignment-plan.md](planning/alignment-plan.md)  
- [docs/guides/Instructions.md](docs/guides/Instructions.md)
