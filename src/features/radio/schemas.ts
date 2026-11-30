import { z } from "zod";
import { optionalText } from "@/lib/validation";

export const radioSchema = z.object({
  primary: optionalText("Primary", 20),
  secondary: optionalText("Secondary", 20),
  auto: optionalText("Auto", 20),
});
