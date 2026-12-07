import { makers } from '../lib/makers';
export function GET() {
  return Response.json(makers);
}
