# Leads Module Integration & Review Plan

This document outlines the operational scope of the **Leads** module and provides a step-by-step review plan to verify its integration with the newly created **Lead Sources** and **Lead Stages** modules.

---

## 1. What the Leads Module Does (Functional Scope)

The **Leads** module is the central feature of the CRM. It handles the core business lifecycle of a potential customer, categorized by three main areas:

### A. Lead Creation & Profile Management
* **Data Fields:** Tracks lead contact details (`leadName`, `companyName`, `mobileNumber`, `alternateMobileNumber`, `email`, location details) alongside qualification fields (`businessType`, `requirementType`, `currentProcess`, `budget`, `timeline`, `expectedCloseDate`, `remarks`).
* **Source & Stage Assignment:** Connects each lead to a configuration-driven **Lead Source** (`leadSourceId`) and **Lead Stage** (`leadStageId`) from the database.
* **Tagging:** Supports dynamic tags (`LeadTag` association) to label and search leads.

### B. Life-cycle & Stage Tracking
* **Audit Activities:** When a lead is created, a system log is automatically generated under `LeadActivity`.
* **Stage Change Logs:** When a lead's stage is updated (e.g., from *New* ➡️ *AI calling pending*), the service automatically logs a `STATUS_CHANGE` activity. This maintains a clear historical timeline of who changed the stage and when.
* **Assignment Tracking:** Handles lead ownership assignment to sales agents (`assignedToId`) and logs `ASSIGNMENT_CHANGE` audit trails.

### C. Pipeline Statistics
* **Pipeline Values:** Aggregates overall sales metrics (sum of budgets for active leads).
* **Stage Distribution:** Groups lead quantities based on their current stage (`leadStageId`) to feed dashboards and pipeline kanban columns.

---

## 2. Integration Architecture: How the Modules Connect

```mermaid
graph TD
  A[Leads Module] -->|1. Categorized by| B[Lead Sources]
  A -->|2. Sequenced through| C[Lead Stages]
  
  subgraph Lead Sources Module
    B1[CRUD APIs] --> B2[Active/Inactive Filter]
  end

  subgraph Lead Stages Module
    C1[CRUD APIs] --> C2[Active/Inactive Filter]
    C1 --> C3[Stage Sequence Reordering]
  end
```

---

## 3. Step-by-Step Review & Verification Checklist

Use this test plan to confirm that your **Leads** module interfaces correctly with the new **Lead Sources** and **Lead Stages** setups:

### Test Case 1: Dropdown Selection Options
* [ ] **Objective:** Ensure inactive or deleted configuration values are not selectable for new/modified leads.
* [ ] **Action:**
  1. Add a new Lead Source (e.g., `Trade Show`) and flag it as **Inactive** (`isActive = false`).
  2. Open the Lead Creation form.
  3. Verify that `Trade Show` **does not** appear in the "Lead Source" selector.
  4. Edit an existing lead currently assigned to `Trade Show`. Verify that the selection is retained (for historical consistency) but cannot be selected for other leads.

### Test Case 2: Creating a Lead with Source & Stage
* [ ] **Objective:** Verify database relations compile and save foreign keys properly.
* [ ] **Action:**
  1. Fill in a new lead payload.
  2. Select an active Lead Source (e.g., `Website`) and Lead Stage (e.g., `New`).
  3. Save the lead.
  4. Query the API `GET /api/v1/leads/:id` and check that `leadSourceId` and `leadStageId` match the IDs of your selections, and that the populated objects (`leadSource: { name }`, `leadStage: { name }`) return names correctly.

### Test Case 3: Verify Stage Change Timelines
* [ ] **Objective:** Ensure that stage transition history is logged.
* [ ] **Action:**
  1. Open a lead profile page.
  2. Change its stage from `New` to `AI calling pending` and save.
  3. Fetch the lead's activity timeline (`GET /api/v1/leads/:id/activities`).
  4. Verify that a new log entry of type `STATUS_CHANGE` exists showing the old stage ID and the new stage ID.

### Test Case 4: Pipeline Stages & Reordering Alignment
* [ ] **Objective:** Confirm that lead lists reflect the sequence order configured by administrators.
* [ ] **Action:**
  1. Go to **Lead Stages** and change the sequence order (e.g., move `Qualified` above `AI calling pending` using the sorting arrows).
  2. Navigate to the main **Leads** page or pipeline dashboard.
  3. Verify that the lead list headers or pipeline board columns arrange themselves dynamically to match the newly configured sequence order.

### Test Case 5: Lead List Query Filters
* [ ] **Objective:** Validate search parameters.
* [ ] **Action:**
  1. Perform a query: `GET /api/v1/leads?leadSourceId=<uuid>`
  2. Confirm that *only* leads matching that specific source are returned.
  3. Perform a query: `GET /api/v1/leads?leadStageId=<uuid>`
  4. Confirm that *only* leads in that pipeline stage are returned.
