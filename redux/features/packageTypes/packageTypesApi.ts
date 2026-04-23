// redux/features/packageTypes/packageTypesApi.js

import { api } from "@/redux/api/apiSlice";


export const packageTypesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Public endpoint - get active package types
    getPackageTypes: builder.query({
      query: () => 'package-get-public',
    }),

  
  }),
});

export const {
  useGetPackageTypesQuery,
} = packageTypesApi;