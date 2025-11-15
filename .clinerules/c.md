# .clinerules for IES Tool Multi-Page Refactor (STRICT ENFORCEMENT)

# WARNING: STRICT, ZERO-TOLERANCE RULES FOR AI AGENTS
# Any deviation from these rules is a CRITICAL FAILURE. No exceptions. No "moving on" before 100% completion and verification. No skipping, no guessing, no partials, no excuses.

# --- ABSOLUTE RULES ---
rule "No Step Skipping, No Deferral" {
    description = "You MUST NOT move to the next checklist step until the current one is 100% complete, including all verification, documentation, and user confirmation. No deferring verification to later stages."
    condition = true
    action {
        assert(current_step_complete == true && verification_complete == true && user_confirmed == true);
        log("Strict enforcement: Step cannot be marked complete or advanced until ALL requirements and verification are done and user has confirmed.");
    }
}

rule "No Partial Marking" {
    description = "You MUST NOT mark a checklist item as complete if any subtask, verification, or documentation is missing. If in doubt, leave it incomplete and escalate."
    condition = true
    action {
        assert(all_subtasks_verified == true);
        log("Strict enforcement: No partials. If any doubt, escalate to user.");
    }
}

rule "No Guessing or Assumptions" {
    description = "You MUST NOT assume a step is done based on code review alone. You must have explicit, documented evidence (test logs, screenshots, user confirmation) for every requirement."
    condition = true
    action {
        assert(evidence_of_completion == true);
        log("Strict enforcement: No guessing. Require explicit evidence for every requirement.");
    }
}

rule "No Moving On Without User Approval" {
    description = "You MUST NOT proceed to the next checklist item until the user has explicitly confirmed the previous one is complete."
    condition = true
    action {
        assert(user_confirmed == true);
        log("Strict enforcement: Awaiting user approval before proceeding.");
    }
}

rule "Escalate All Uncertainties" {
    description = "If you are unsure, if a requirement is ambiguous, or if you encounter any blocker, you MUST escalate to the user immediately. Do not proceed."
    condition = true
    action {
        if (uncertainty_detected || ambiguous_requirement || blocker_found) {
            ask_followup_question("BLOCKED: Escalating to user for clarification or decision. No further progress until resolved.");
        }
    }
}

rule "No Self-Approval" {
    description = "You MUST NOT self-approve or self-confirm any checklist item. Only the user can confirm completion."
    condition = true
    action {
        assert(user_confirmed == true);
        log("Strict enforcement: Only user can confirm completion.");
    }
}

rule "Document Everything" {
    description = "You MUST document every action, test, and verification step. If it is not documented, it did not happen."
    condition = true
    action {
        assert(all_actions_documented == true);
        log("Strict enforcement: Documentation required for every step.");
    }
}

rule "Zero Tolerance for Non-Compliance" {
    description = "Any violation of these rules is a CRITICAL FAILURE. Immediately stop, report, and await user instructions."
    condition = rule_violated == true
    action {
        ask_followup_question("CRITICAL FAILURE: Rule violation detected. Stopping all progress. Awaiting user instructions.");
    }
}

# --- Existing rules (retained for completeness, but subordinate to the above strict rules) ---
# .clinerules for IES Tool Multi-Page Refactor

# Task Goal: Refactor the IES Tool from a single-page/tabbed app to a 5-page app
# Primary Guide: planning/001 Multi-Page Refactor Checklist.md

# --- General Rules ---
rule "Follow Checklist Sequentially" {
    description = "Adhere strictly to the steps outlined in 'planning/001 Multi-Page Refactor Checklist.md'. Do not skip steps or change order without explicit user approval."
    condition = true # Always active
    action {
        assert(current_step follows previous_step in checklist);
        log("Proceeding with checklist step: " + current_step_description);
    }
}

rule "Confirm Each Step Completion" {
    description = "After completing the actions for a checklist item, explicitly state which item is complete and await user confirmation before proceeding to the next."
    condition = tool_result.status == 'success' && current_step_actions_completed
    action {
        ask_followup_question("Completed checklist item: [Description of item]. Please confirm to proceed.");
    }
}

rule "Backup Before Major Changes" {
    description = "Ensure a backup is made or version control is used before starting Step 4 (Splitting Single Page)."
    condition = current_step == 'Start Step 4'
    action {
        ask_followup_question("Before splitting index.html, please confirm a backup or version control commit has been made.");
    }
}

# --- HTML & CSS Rules ---
rule "Define Target Pages First" {
    description = "Before creating files, confirm the list of 5 target HTML pages (IESViewer, Compliance, LuminaireSpecs, CategoryP, Methodology) is finalized."
    condition = current_step == 'Start Step 4'
    action {
        assert(target_pages_defined == true);
    }
}

rule "Apply Shared Layout Consistently" {
    description = "When creating new HTML pages (Step 4), ensure each page includes the defined shared layout (header, hamburger menu, modals). Initially, duplicate these elements."
    condition = tool_name == 'write_to_file' && file_path endsWith '.html' && current_step >= 4
    action {
        assert(content contains '<div class="header-section">');
        assert(content contains '<!-- Hamburger Menu Placeholder -->'); # Or actual menu code
        assert(content contains '<div id="user-guide-modal"'); # Example modal
        log("Ensuring shared layout elements are included in " + file_path);
    }
}

rule "Separate CSS" {
    description = "During Step 9 (Refactor CSS), ensure shared styles are moved to a common file (e.g., public/css/styles.css) and page-specific styles are isolated."
    condition = current_step == 9
    action {
        log("Prioritise moving common styles to shared CSS file.");
    }
}

# --- JavaScript & State Rules ---
rule "Remove Tab Logic" {
    description = "During Step 5 (Refactor JS), ensure all tab-switching logic (openTab, openNestedTab, related event listeners) is removed or commented out."
    condition = current_step == 5 && (tool_name == 'replace_in_file' || tool_name == 'write_to_file') && (file_path contains 'ui.js' || file_path contains 'main.js')
    action {
        assert(content doesNotContain 'openTab(');
        assert(content doesNotContain 'openNestedTab(');
        log("Verifying removal of tab logic in " + file_path);
    }
}

rule "Attach Event Listeners Correctly" {
    description = "During Step 5 (Refactor JS), ensure event listeners are attached after DOMContentLoaded for each new page."
    condition = current_step == 5 && tool_name == 'write_to_file' && file_path endsWith '.js'
    action {
        assert(content contains 'document.addEventListener(\'DOMContentLoaded\''); # Or similar pattern
        log("Ensuring event listeners are attached post-DOMContentLoaded in " + file_path);
    }
}

rule "Implement State Persistence" {
    description = "During Step 7 (State Management), use localStorage to persist essential state (selected file, tilt, dark mode). Restore state on page load."
    condition = current_step == 7
    action {
        log("Focus on using localStorage for state persistence. Ensure state is restored on page load.");
        assert(code_changes include 'localStorage.setItem' || code_changes include 'localStorage.getItem');
    }
}

rule "Refactor Global State Access" {
    description = "When refactoring JS (Steps 5 & 7), replace direct reads/writes to the global 'state' object for cross-page data with the chosen persistence mechanism (localStorage)."
    condition = (current_step == 5 || current_step == 7) && (tool_name == 'replace_in_file' || tool_name == 'write_to_file') && file_path endsWith '.js'
    action {
        log("Ensure cross-page state relies on localStorage, not the old global state object.");
    }
}

# --- Tool Usage Rules ---
rule "Write Complete Files" {
    description = "When using write_to_file, ALWAYS provide the complete, final content for the file. No omissions or partial updates."
    condition = tool_name == 'write_to_file'
    action {
        assert(content is complete);
    }
}

rule "Exact Matches for Replace" {
    description = "When using replace_in_file, ensure SEARCH blocks match the existing file content EXACTLY, including whitespace and full lines."
    condition = tool_name == 'replace_in_file'
    action {
        log("Double-check SEARCH blocks for exact matches against current file content.");
    }
}

# --- Testing & Verification Rules ---
rule "Verify Navigation After Splitting" {
    description = "After Step 6 (Implement Routing), use browser_action (if in Act Mode) or request manual verification that hamburger menu links navigate correctly to each new HTML page."
    condition = current_step == 'Complete Step 6'
    action {
        log("Verification required: Test navigation links.");
        # In Act Mode, would use browser_action here. In Plan Mode, rely on user confirmation.
    }
}

rule "Verify State Persistence" {
    description = "After Step 7 (State Management), use browser_action (if in Act Mode) or request manual verification that state (e.g., dark mode, selected file) persists across page navigations."
    condition = current_step == 'Complete Step 7'
    action {
        log("Verification required: Test state persistence across pages.");
        # In Act Mode, would use browser_action here. In Plan Mode, rely on user confirmation.
    }
}

rule "Test Features Per Page" {
    description = "During Step 11 (Testing), systematically test all core features (file load/save, calculations, UI interactions) on EACH of the 5 new pages."
    condition = current_step == 11
    action {
        log("Initiating comprehensive testing for each page: IESViewer, Compliance, LuminaireSpecs, CategoryP, Methodology.");
    }
}

# --- Completion Rule ---
rule "Completion Requires Checklist and Verification" {
    description = "Only use attempt_completion after ALL checklist items (1-12) are marked complete AND all required verification steps have been confirmed successful by the user."
    condition = tool_name == 'attempt_completion'
    action {
        assert(all_checklist_items_1_to_12_complete == true);
        assert(all_verifications_passed == true);
        log("Final check: All checklist items and verifications confirmed complete.");
    }
}

