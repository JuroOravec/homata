import type z from "zod";

import type { OperationResponse } from "@/temporal/types";

/**
 * Validates model fields against Zod validators.
 *
 * This function validates only the fields that are present in the data object,
 * and optionally checks for extra fields or missing required fields.
 *
 * This validator defaults to the most-strict mode, meaning that any extra fields
 * or missing required fields will cause errors.
 *
 * @param data - The data object to validate (may be partial)
 * @param validators - Object of Zod schemas keyed by field names (e.g., BankAccountZod)
 * @param options - Configuration options
 * @param options.allowPartial - If true, missing fields won't cause errors (default: false)
 * @param options.allowExtra - If true, extra fields not in validators WILL cause errors (default: false)
 * @param options.skipFields - Array of field names to skip during validation (e.g., fields set by Prisma automatically)
 *
 * @returns Object with either an error message or validated data
 *
 * @example
 * ```typescript
 * // Validate partial data (only fields present)
 * const result = validateModelFields(
 *   { name: "Test", accountLast4: "1234" },
 *   BankAccountZod,
 *   { allowPartial: true, allowExtra: false }
 * );
 * if (result.error) {
 *   return { error: result.error };
 * }
 * // Use result.data
 *
 * // Validate complete data (all fields required)
 * const fullResult = validateModelFields(
 *   { name: "Test", accountLast4: "1234", ...allFields },
 *   BankAccountZod,
 *   { allowPartial: false, allowExtra: false }
 * );
 *
 * // Skip fields that are set automatically (e.g., by Prisma)
 * const createResult = validateModelFields(
 *   createData,
 *   DocumentZod,
 *   { allowPartial: false, allowExtra: false, skipFields: ["uploadedAt", "expiresAt", "updatedAt", "homeId"] }
 * );
 * ```
 */
export function validateModelFields<
  TValidators extends Record<string, z.ZodSchema>,
  TData extends Record<string, unknown>
>(
  data: TData,
  validators: TValidators,
  options: {
    allowPartial?: boolean;
    allowExtra?: boolean;
    skipFields?: ((keyof TData) | (keyof TValidators))[];
  } = {}
): OperationResponse<TData> {
  const { allowPartial = false, allowExtra = false, skipFields = [] } = options;

  const skipFieldsSet = new Set(skipFields);
  // Filter out skipped fields from data keys for validation checks
  const validatorKeys = new Set(Object.keys(validators)).difference(skipFieldsSet);
  const dataKeys = new Set(Object.keys(data)).difference(skipFieldsSet);

  // Check for extra fields that are not in validators
  if (!allowExtra) {
    const extraFields = dataKeys.difference(validatorKeys);
    if (extraFields.size > 0) {
      const extraFieldsStr = [...extraFields].join(", ");
      const error = `Unknown fields: ${extraFieldsStr}. These fields are not defined on the model.`;
      return {
        data: null,
        status: 400,
        error,
      };
    }
  }

  // If not allowing partial, check for missing required fields
  if (!allowPartial) {
    const missingFields = validatorKeys.difference(dataKeys);
    if (missingFields.size > 0) {
      const missingFieldsStr = [...missingFields].join(", ");
      const error = `Missing required fields: ${missingFieldsStr}`;
      return {
        data: null,
        status: 400,
        error,
      };
    }
  }

  // Validate only the fields that are present in data if we allow partials
  const keysToValidate = allowPartial ? dataKeys : validatorKeys;

  const errors: string[] = [];
  for (const key of keysToValidate) {
    const validator = validators[key as keyof TValidators | string];
    const value = data[key as keyof typeof data];

    // If there isn't a matching validator for this field, it's because
    // we're iterating over the fields of the data object, NOT the validator object.
    if (!validator) {
      // Skip unknown fields if we allow extras
      if (allowExtra) {
        continue;
      } else {
        errors.push(
          `Unknown field: ${key}. This field is not defined on the model.`
        );
        continue;
      }
    }

    // In this branch, there IS a validator for the field.
    // Validate the field
    const result = validator.safeParse(value);
    if (!result.success) {
      const errorMessages = result.error.issues
        .map((e) => e.message)
        .join(", ");
      errors.push(`${key}: ${errorMessages}`);
    }
  }

  // Return validation errors if any
  if (errors.length > 0) {
    const error = `Validation errors: ${errors.join("; ")}`;
    return {
      data: null,
      status: 400,
      error,
    };
  }

  return {
    data,
    status: 200,
    error: null,
  };
}
