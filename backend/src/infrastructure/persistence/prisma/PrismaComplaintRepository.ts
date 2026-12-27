import type { Complaint as Row, PrismaClient } from '@prisma/client';
import type { ComplaintPort, NewComplaint } from '../../../application/features/complaints/ports/ComplaintPort.ts';
import type { Complaint, ComplaintDecision, SeriousCategory } from '../../../domain/entities/Complaint.ts';

function toDomain(row: Row): Complaint {
  return {
    ...row,
    category: row.category as SeriousCategory,
    // Anything unexpected in the column counts as still undecided.
    status: row.status === 'accepted' || row.status === 'dismissed' ? row.status : 'pending',
  };
}

export class PrismaComplaintRepository implements ComplaintPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findPending(sessionId: string, category: SeriousCategory): Promise<Complaint | null> {
    const row = await this.prisma.complaint.findFirst({ where: { sessionId, category, status: 'pending' } });
    return row ? toDomain(row) : null;
  }

  async findById(id: string): Promise<Complaint | null> {
    const row = await this.prisma.complaint.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async listPending(): Promise<Complaint[]> {
    const rows = await this.prisma.complaint.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    return rows.map(toDomain);
  }

  async create(complaint: NewComplaint): Promise<Complaint> {
    return toDomain(await this.prisma.complaint.create({ data: complaint }));
  }

  async decide(id: string, decision: ComplaintDecision): Promise<boolean> {
    // The status filter makes two simultaneous decisions impossible.
    const { count } = await this.prisma.complaint.updateMany({
      where: { id, status: 'pending' },
      data: { status: decision },
    });

    return count === 1;
  }
}
