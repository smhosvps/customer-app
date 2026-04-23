import { api } from "@/redux/api/apiSlice";

export const deliveryOptionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getDeliveryOptions: builder.query({
      query: () => 'get-all-delivery-option',
    }),
   
  }),
});

export const {
  useGetDeliveryOptionsQuery,
} = deliveryOptionsApi;