import type { FunctionContext, NodeInput, ProcessedArg, QueryElement } from '../../types.js';
import { findBestMatch, SUGGESTION_THRESHOLD } from '../utils/fuzzy-match.js';
import { executeFunction } from './execute-function.js';
import { getCustomProcessor } from './factory-function-processors.js';
import {
  FACTORY_FUNCTION_SCHEMAS,
  getFunctionSchema,
  getMaxArgCount,
  getRequiredArgCount,
} from './factory-function-schemas.js';
import { processArg } from './process-arg.js';

/**
 * Recursively processes a parsed JSON object to execute filterFactory and measureFactory functions.
 * It includes comprehensive validation based on function schemas.
 *
 * @param input - The input containing parsed object and context.
 * @returns The result of the executed function or the processed nested structure.
 */
export function processNode(input: NodeInput): QueryElement {
  const { data: parsedObject } = input;
  const { dataSource, schemaIndex, pathPrefix } = input.context;
  const { function: functionPath, args } = parsedObject;
  const actualPathPrefix = pathPrefix ? `${pathPrefix}.` : '';

  // Get the schema for this function
  const schema = getFunctionSchema(functionPath);
  if (!schema) {
    const knownFunctions = Object.keys(FACTORY_FUNCTION_SCHEMAS);
    const fnMatch = findBestMatch(functionPath, knownFunctions, (fn) => fn);
    const suggestion =
      fnMatch && fnMatch.distance <= SUGGESTION_THRESHOLD ? ` Did you mean '${fnMatch.best}'?` : '';
    throw new Error(
      `${actualPathPrefix}function: Unknown function '${functionPath}'.${suggestion}`,
    );
  }

  // Validate argument count
  const requiredCount = getRequiredArgCount(functionPath);
  const maxCount = getMaxArgCount(functionPath);

  if (args.length < requiredCount) {
    throw new Error(
      `${actualPathPrefix}function: Expected at least ${requiredCount} arguments, got ${args.length}`,
    );
  }

  if (args.length > maxCount) {
    throw new Error(
      `${actualPathPrefix}function: Expected at most ${maxCount} arguments, got ${args.length}`,
    );
  }

  // Validate and process each argument using the schema
  const processedArgs: ProcessedArg[] = [];
  const argErrorMsgs: string[] = [];

  for (let i = 0; i < Math.max(args.length, schema.length); i++) {
    const argSchema = schema[`${i}`];
    const rawArg = args[`${i}`];
    const fullArgPath = actualPathPrefix ? `${actualPathPrefix}args[${i}]` : `args[${i}]`;

    // Handle missing optional arguments
    if (rawArg === undefined) {
      if (argSchema?.required) {
        argErrorMsgs.push(`${fullArgPath}: Missing required argument (expected ${argSchema.type})`);
      } else if (i < args.length - 1) {
        // Keep the slot of a skipped optional argument when a later one follows, so the later
        // arguments stay at their positions (e.g. a config after an omitted anchor).
        processedArgs.push(undefined);
      }
      continue;
    }

    // Handle extra arguments beyond schema
    if (!argSchema) {
      argErrorMsgs.push(`${fullArgPath}: Unexpected argument`);
      continue;
    }

    // Validate and transform the argument - collect errors instead of throwing
    try {
      const processedArg = processArg({
        data: rawArg,
        context: {
          dataSource,
          schemaIndex,
          pathPrefix: fullArgPath,
          argSchema: argSchema,
        },
      });
      processedArgs.push(processedArg);
    } catch (error) {
      // Collect error messages and continue processing other arguments
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      argErrorMsgs.push(errorMsg);
      // Continue processing other args instead of stopping
    }
  }

  // After processing all arguments, check if we have errors
  if (argErrorMsgs.length > 0) {
    const combinedErrorMsg = argErrorMsgs.join('; ');
    throw new Error(combinedErrorMsg);
  }

  // Run custom processing if the function has it
  let finalArgs = processedArgs;
  const customProcessor = getCustomProcessor(functionPath);
  if (customProcessor) {
    try {
      const processingContext: FunctionContext = {
        dataSource,
        schemaIndex,
        pathPrefix: actualPathPrefix,
      };

      finalArgs = customProcessor(processedArgs, processingContext);
    } catch (validationError) {
      const errorMsg =
        validationError instanceof Error ? validationError.message : 'Unknown validation error';
      throw new Error(errorMsg);
    }
  }

  // Execute the function with validated arguments
  return executeFunction(functionPath, finalArgs);
}
