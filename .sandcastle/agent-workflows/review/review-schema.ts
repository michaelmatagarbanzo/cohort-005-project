import { z } from "zod/v4";

// The findings the review left unfixed. The workflow posts each one as an
// inline comment on the pull request, on its file and line. One outside the
// diff goes in the verdict instead.
export const reviewSchema = z
  .strictObject({
    comments: z
      .array(
        z.strictObject({
          path: z
            .string()
            .min(1)
            .describe("The file, relative to the repository root."),
          line: z
            .number()
            .int()
            .positive()
            .describe(
              "A line in the file as it is now, inside a hunk of the diff against the base. A comment outside the hunks moves to the verdict."
            ),
          body: z
            .string()
            .min(1)
            .describe(
              "The finding, in Markdown: the rule or spec line it breaks, the decision a person has to make, and what you recommend."
            ),
        })
      )
      .describe(
        "One entry per finding you left because a person has to decide it. Empty is the goal."
      ),
  })
  .describe("The review's inline comments.");
