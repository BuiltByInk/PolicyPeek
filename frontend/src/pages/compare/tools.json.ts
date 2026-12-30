import type { APIRoute } from "astro";
import { PICKER_DATA } from "../../comparePickerData";

// Every tool on every plan, for the picker on /compare/. Static, built from the
// catalog; the page fetches it only when a visitor uses the picker.
export const GET: APIRoute = () => Response.json(PICKER_DATA);
