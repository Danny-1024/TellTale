import { DurableObject } from 'cloudflare:workers';

// Keep the original SQLite namespaces intact. The lesson API must never read
// these stores, resume retired jobs, or expose old records via RPC.
class ArchivedStore extends DurableObject {
  fetch(): Response {
    return new Response(null, { status: 410 });
  }

  async alarm(): Promise<void> {
    // A pre-upgrade alarm can still fire once. Leave the stored data untouched.
  }
}

export class CourseRoom extends ArchivedStore {}
export class FamilyStore extends ArchivedStore {}
export class OrgStore extends ArchivedStore {}
