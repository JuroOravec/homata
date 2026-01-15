import * as authActivities from "@/features/auth/activities";
import * as documentsActivities from "@/features/documents/activities";
import * as financeBankAccountsActivities from "@/features/financeBankAccounts/activities";
import * as financeBankCardsActivities from "@/features/financeBankCards/activities";
import * as homeActivities from "@/features/home/activities";
import * as workspaceActivities from "@/features/workspace/activities";

/**
 * All Temporal activities.
 * 
 * There is a validation script in `scripts/validate/temporal-activities.ts`
 * that ensures all feature activities are registered in this object.
 */
export const activities = {
  ...authActivities,
  ...documentsActivities,
  ...financeBankAccountsActivities,
  ...financeBankCardsActivities,
  ...homeActivities,
  ...workspaceActivities,
};
