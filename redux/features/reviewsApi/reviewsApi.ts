import { api } from "@/redux/api/apiSlice";

// Types
export interface Review {
  id: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  rating: number;
  comment: string;
  date: string;
  images?: string[];
  response?: {
    comment: string;
    respondedAt: string;
  };
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    rating: number;
    count: number;
  }[];
}

export interface ReviewsResponse {
  success: boolean;
  data: {
    reviews: Review[];
    stats: ReviewStats;
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  };
}

export interface CreateReviewRequest {
  partnerId: string;
  rating: number;
  comment: string;
  deliveryId: string;
  images?: string[];
}

export interface UpdateReviewRequest {
  partnerId: string;
  reviewId: string;
  rating?: number;
  comment?: string;
  images?: string[];
}

export interface RespondToReviewRequest {
  partnerId: string;
  reviewId: string;
  comment: string;
}

export interface DeleteReviewRequest {
  partnerId: string;
  reviewId: string;
}

export interface ReviewResponse {
  success: boolean;
  message: string;
  data: {
    review: Review;
    stats?: {
      averageRating: number;
      totalReviews: number;
    };
  };
}

// API Slice
export const reviewsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Get all reviews for a partner with pagination
    getPartnerReviews: builder.query<
      ReviewsResponse,
      {
        partnerId: string;
        page?: number;
        limit?: number;
        sort?: 'latest' | 'highest' | 'lowest';
      }
    >({
      query: ({ partnerId, page = 1, limit = 10, sort = 'latest' }) => ({
        url: `partners/${partnerId}/reviews`,
        params: { page, limit, sort },
      }),
    }),

    // Create a new review
    createReview: builder.mutation<ReviewResponse, CreateReviewRequest>({
      query: ({ partnerId, ...data }) => ({
        url: `partners/${partnerId}/reviews`,
        method: 'POST',
        body: data,
      }),
    }),

    // Update an existing review
    updateReview: builder.mutation<ReviewResponse, UpdateReviewRequest>({
      query: ({ partnerId, reviewId, ...data }) => ({
        url: `partners/${partnerId}/reviews/${reviewId}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // Respond to a review (delivery partner only)
    respondToReview: builder.mutation<ReviewResponse, RespondToReviewRequest>({
      query: ({ partnerId, reviewId, ...data }) => ({
        url: `partners/${partnerId}/reviews/${reviewId}/respond`,
        method: 'POST',
        body: data,
      }),
    }),

    // Delete a review
    deleteReview: builder.mutation<
      { success: boolean; message: string },
      DeleteReviewRequest
    >({
      query: ({ partnerId, reviewId }) => ({
        url: `partners/${partnerId}/reviews/${reviewId}`,
        method: 'DELETE',
      }),
    }),

    // Get review statistics for a partner
    getReviewStats: builder.query<ReviewStats, string>({
      query: (partnerId) => `partners/${partnerId}/stats`,
    }),
  }),
});

// Export hooks
export const {
  useGetPartnerReviewsQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useRespondToReviewMutation,
  useDeleteReviewMutation,
  useGetReviewStatsQuery,
  usePrefetch,
} = reviewsApi;