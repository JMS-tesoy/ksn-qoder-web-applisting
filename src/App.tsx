import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AgentListingsProvider } from './context/AgentListingsContext';
import { AgentServicesProvider } from './context/AgentServicesContext';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { LeadsProvider } from './context/LeadsContext';
import { ListingsProvider } from './context/ListingsContext';
import { MessagesProvider } from './context/MessagesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { OffersProvider } from './context/OffersContext';
import { ReservationsProvider } from './context/ReservationsContext';
import { SellerModalProvider } from './context/SellerModalContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ViewingsProvider } from './context/ViewingsContext';
import { AdminRouteGate } from './components/AdminRouteGate';
import { AgentRouteGate } from './components/AgentRouteGate';
import { AuthLandingGate } from './components/AuthLandingGate';
import { Layout } from './components/Layout';
import { ListingsRoute } from './components/ListingsRoute';
import { ScrollToTop } from './components/ScrollToTop';
import { Account } from './pages/Account';
import { AdminAgentApplications } from './pages/AdminAgentApplications';
import { AdminPayments } from './pages/AdminPayments';
import { AdminRequests } from './pages/AdminRequests';
import { AdminVerifications } from './pages/AdminVerifications';
import { AgentApplication } from './pages/AgentApplication';
import { AgentBilling } from './pages/AgentBilling';
import { AgentBoosts } from './pages/AgentBoosts';
import { AgentDashboard } from './pages/AgentDashboard';
import { AgentLeads } from './pages/AgentLeads';
import { AgentMessages } from './pages/AgentMessages';
import { AgentOffers } from './pages/AgentOffers';
import { AgentReservations } from './pages/AgentReservations';
import { AgentVerification } from './pages/AgentVerification';
import { AgentVisits } from './pages/AgentVisits';
import { Compare } from './pages/Compare';
import { ConfirmEmail } from './pages/ConfirmEmail';
import { Favorites } from './pages/Favorites';
import { ForgotPassword } from './pages/ForgotPassword';
import { Guide } from './pages/Guide';
import { Home } from './pages/Home';
import { ListingDetail } from './pages/ListingDetail';
import { Login } from './pages/Login';
import { MyVisits } from './pages/MyVisits';
import { Messages } from './pages/Messages';
import { NotFound } from './pages/NotFound';
import { Notifications } from './pages/Notifications';
import { OfferDetail } from './pages/OfferDetail';
import { Offers } from './pages/Offers';
import { ReservationDetail } from './pages/ReservationDetail';
import { Reservations } from './pages/Reservations';
import { ResetPassword } from './pages/ResetPassword';
import { Signup } from './pages/Signup';

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <ListingsProvider>
          <AuthProvider>
            <FavoritesProvider>
              <CompareProvider>
                <ViewingsProvider>
                  <MessagesProvider>
                    <NotificationsProvider>
                      <ReservationsProvider>
                        <OffersProvider>
                          <LeadsProvider>
                            <AgentListingsProvider>
                              <AgentServicesProvider>
                              <SellerModalProvider>
                                <ScrollToTop />
                                <AuthLandingGate />
                                <Routes>
                                  <Route element={<Layout />}>
                                    <Route element={<Home />} index />
                                    <Route element={<ListingsRoute />} path="listings" />
                                    <Route element={<ListingDetail />} path="listings/:slug" />
                                    <Route element={<Favorites />} path="favorites" />
                                    <Route element={<Compare />} path="compare" />
                                    <Route element={<Guide />} path="guide" />
                                    <Route element={<MyVisits />} path="visits" />
                                    <Route element={<Reservations />} path="reservations" />
                                    <Route
                                      element={<ReservationDetail />}
                                      path="reservations/:reference"
                                    />
                                    <Route element={<Offers />} path="offers" />
                                    <Route element={<OfferDetail />} path="offers/:reference" />
                                    <Route element={<Messages />} path="messages" />
                                    <Route element={<Notifications />} path="notifications" />
                                    <Route
                                      element={<AgentApplication />}
                                      path="become-agent"
                                    />
                                    <Route element={<AdminRouteGate />}>
                                      <Route
                                        element={<AdminAgentApplications />}
                                        path="admin/agents"
                                      />
                                      <Route element={<AdminPayments />} path="admin/payments" />
                                      <Route
                                        element={<AdminVerifications />}
                                        path="admin/verifications"
                                      />
                                      <Route element={<AdminRequests />} path="admin/requests" />
                                    </Route>
                                    <Route element={<AgentRouteGate />}>
                                      <Route element={<AgentDashboard />} path="agent" />
                                      <Route element={<AgentLeads />} path="agent/leads" />
                                      <Route element={<AgentMessages />} path="agent/messages" />
                                      <Route element={<AgentOffers />} path="agent/offers" />
                                      <Route
                                        element={<AgentReservations />}
                                        path="agent/reservations"
                                      />
                                      <Route element={<AgentVisits />} path="agent/visits" />
                                      <Route
                                        element={<AgentVerification />}
                                        path="agent/verification"
                                      />
                                      <Route element={<AgentBilling />} path="agent/billing" />
                                      <Route element={<AgentBoosts />} path="agent/boosts" />
                                    </Route>
                                    <Route element={<Login />} path="login" />
                                    <Route element={<ForgotPassword />} path="forgot-password" />
                                    <Route element={<ResetPassword />} path="reset-password" />
                                    <Route element={<ConfirmEmail />} path="confirm-email" />
                                    <Route element={<Signup />} path="signup" />
                                    <Route element={<Account />} path="account" />
                                    <Route element={<NotFound />} path="*" />
                                  </Route>
                                </Routes>
                              </SellerModalProvider>
                              </AgentServicesProvider>
                            </AgentListingsProvider>
                          </LeadsProvider>
                        </OffersProvider>
                      </ReservationsProvider>
                    </NotificationsProvider>
                  </MessagesProvider>
                </ViewingsProvider>
              </CompareProvider>
            </FavoritesProvider>
          </AuthProvider>
          </ListingsProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
