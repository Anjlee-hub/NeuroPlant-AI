import { createBrowserRouter, Navigate } from "react-router-dom";

import { ErrorBoundary } from "@/app/error-boundary";
import {
  EntryRedirect,
  PublicOnly,
  RequireAuth,
} from "@/components/auth-route-guards";
import { AdminRoute } from "@/components/auth/admin-route";
import { RootLayout } from "@/components/layout/root-layout";
import Maps from "@/pages/maps";
import AdminDashboard from "@/pages/AdminDashboard";
import Cart from "@/pages/Cart";
import CropDoctor from "@/pages/CropDoctor";
import OrderHistory from "@/pages/OrderHistory";
import PlantHealthReport from "@/pages/PlantHealthReport";
import PlantMonitoring from "@/pages/PlantMonitoring";
import PlantRegistration from "@/pages/PlantRegistration";
import PlatformManagement from "@/pages/PlatformManagement";
import { AssistantPage } from "@/pages/assistant";
import { CommunityPage } from "@/pages/community";
import { ConsultationsPage } from "@/pages/consultations";
import { FarmerCalendarPage } from "@/pages/farmer-calendar";
import { GovernmentSchemesPage } from "@/pages/government-schemes";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { MfaSetupPage } from "@/pages/mfa-setup";
import { MfaVerifyPage } from "@/pages/mfa-verify";
import { MarketplaceBuyPage } from "@/pages/marketplace-buy";
import { MarketplaceFavoritesPage } from "@/pages/marketplace-favorites";
import { MarketplaceListingDetailPage } from "@/pages/marketplace-listing-detail";
import { MarketplaceListingFormPage } from "@/pages/marketplace-listing-form";
import {
  MarketplaceDashboardPage,
  MarketplaceHubPage,
} from "@/pages/marketplace-dashboard";
import { MessagesDetailPage } from "@/pages/messages-detail";
import { MessagesListPage } from "@/pages/messages-list";
import { MyReviewsPage } from "@/pages/my-reviews";
import { NotFoundPage } from "@/pages/not-found";
import { OfflineQueuePage } from "@/pages/offline-queue";
import { ProductMarketBrowsePage } from "@/pages/product-market-browse";
import { ProductMarketDetailPage } from "@/pages/product-market-detail";
import { ProfilePage } from "@/pages/profile";
import { RegisterPage } from "@/pages/register";
import { ScanCropPage } from "@/pages/scan-crop";
import { ScanDetailPage } from "@/pages/scan-detail";
import { ScanDoctorPage } from "@/pages/scan-doctor";
import { ScanHistoryPage } from "@/pages/scan-history";
import { SellerDashboardPage } from "@/pages/seller-dashboard";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <EntryRedirect />,
    errorElement: <ErrorBoundary />,
  },
  {
    element: <PublicOnly />,
    errorElement: <ErrorBoundary />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/login/mfa", element: <MfaVerifyPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <ErrorBoundary />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { path: "/home", element: <HomePage /> },
          { path: "/cart", element: <Cart /> },
          { path: "/orders", element: <OrderHistory /> },
          { path: "/settings/mfa", element: <MfaSetupPage /> },
          { path: "/profile", element: <ProfilePage /> },
          { path: "/scans", element: <ScanHistoryPage /> },
          { path: "/scans/:scanId", element: <ScanDetailPage /> },
          {
            path: "/scans/:scanId/doctor",
            element: <ScanDoctorPage />,
          },
          { path: "/offline", element: <OfflineQueuePage /> },
          { path: "/detect", element: <ScanCropPage /> },
          { path: "/doctor", element: <Navigate to="/scans" replace /> },
          { path: "/crop-doctor", element: <CropDoctor /> },
          { path: "/plant-health-report", element: <PlantHealthReport /> },
          { path: "/calendar", element: <FarmerCalendarPage /> },
          { path: "/plants/register", element: <PlantRegistration /> },
          { path: "/plants/monitoring", element: <PlantMonitoring /> },
          {
            path: "/admin",
            element: (
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            ),
          },
          {
            path: "/admin/platform",
            element: (
              <AdminRoute>
                <PlatformManagement />
              </AdminRoute>
            ),
          },
          { path: "/schemes", element: <GovernmentSchemesPage /> },
          { path: "/community", element: <CommunityPage /> },
          { path: "/consultations", element: <ConsultationsPage /> },
          {
            path: "/marketplace",
            element: <MarketplaceHubPage />,
            children: [
              {
                index: true,
                element: <Navigate to="/marketplace/browse" replace />,
              },
              { path: "browse", element: <MarketplaceBuyPage /> },
              { path: "listings", element: <MarketplaceDashboardPage /> },
              {
                path: "listings/new",
                element: <MarketplaceListingFormPage />,
              },
              {
                path: "listings/:listingId/edit",
                element: <MarketplaceListingFormPage />,
              },
              {
                path: "listings/:listingId",
                element: <MarketplaceListingDetailPage />,
              },
              {
                path: "favorites",
                element: <MarketplaceFavoritesPage />,
              },
              { path: "my-reviews", element: <MyReviewsPage /> },
              { path: "shop", element: <SellerDashboardPage /> },
              { path: "products", element: <ProductMarketBrowsePage /> },
              { path: "products/:id", element: <ProductMarketDetailPage /> },
              { path: "messages", element: <MessagesListPage /> },
              {
                path: "messages/:conversationId",
                element: <MessagesDetailPage />,
              },
            ],
          },
          { path: "/assistant", element: <AssistantPage /> },
          { path: "/maps", element: <Maps /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
