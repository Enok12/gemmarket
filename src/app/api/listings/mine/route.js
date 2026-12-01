export const dynamic = 'force-dynamic'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiError } from '@/lib/utils'

export async function GET(req) {
  try {
    const currentUser = getUserFromRequest(req)
    if (!currentUser) return apiError('Unauthorized', 401)

    const { searchParams } = new URL(req.url)
    const limitParam = searchParams.get('limit') || '50'
    const fetchAll   = limitParam === 'all'
    const page       = Math.max(1, parseInt(searchParams.get('page') || '1') || 1)
    const limit      = fetchAll ? null : Math.max(1, parseInt(limitParam) || 50)
    const skip       = fetchAll ? 0 : (page - 1) * limit
    const userWhere  = { userId: currentUser.userId }

    const [
      listings,
      total,
      approvedCount,
      pendingCount,
      rejectedCount,
      clicksAgg,
    ] = await Promise.all([
      prisma.listing.findMany({
        where:   userWhere,
        ...(fetchAll ? {} : { skip, take: limit }),
        orderBy: { createdAt: 'desc' },
        include: { images: { take: 1 }, tracking: true },
      }),
      prisma.listing.count({ where: userWhere }),
      prisma.listing.count({ where: { ...userWhere, status: 'APPROVED' } }),
      prisma.listing.count({ where: { ...userWhere, status: 'PENDING' } }),
      prisma.listing.count({ where: { ...userWhere, status: 'REJECTED' } }),
      prisma.tracking.aggregate({
        where: { listing: userWhere },
        _sum:  { whatsappClicks: true },
      }).catch(() => ({ _sum: { whatsappClicks: 0 } })),
    ])

    return apiSuccess({
      listings,
      stats: {
        total,
        approved: approvedCount,
        pending:  pendingCount,
        rejected: rejectedCount,
        clicks:   clicksAgg?._sum?.whatsappClicks ?? 0,
      },
      pagination: {
        page:       fetchAll ? 1 : page,
        limit:      fetchAll ? total : limit,
        total,
        totalPages: fetchAll ? 1 : Math.ceil(total / limit),
      },
    })
  } catch (err) {
    console.error('Get my listings error:', err)
    return apiError('Internal server error', 500)
  }
}
