import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AgentListingsProvider } from './context/AgentListingsContext';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { MessagesProvider } from './context/MessagesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { ReservationsProvider } from './context/ReservationsContext';
import { SellerModalProvider } from './context/SellerModalContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ViewingsProvider } from './context/ViewingsContext';
import { Layout } from './components/Layout';
import { ScrollToTop } from './components/ScrollToTop';
import { Account } from './pages/Account';
import { AgentDashboard } from './pages/AgentDashboard';
import { Compare } from './pages/Compare';
import { Favorites } from './pages/Favorites';
import { Home } from './pages/Home';
import { ListingDetail } from './pages/ListingDetail';
import { Listings } from './pages/Listings';
import { Login } from './pages/Login';
import { MyVisits } from './pages/MyVisits';
import { Messages } from './pages/Messages';
import { NotFound } from './pages/NotFound';
import { Notifications } from './pages/Notifications';
import { ReservationDetail } from './pages/ReservationDetail';
import { Reservations } from './pages/Reservations';
import { Signup } from './pages/Signup';

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <FavoritesProvider>
              <CompareProvider>
                <ViewingsProvider>
                  <MessagesProvider>
                    <NotificationsProvider>
                      <ReservationsProvider>
                        <AgentListingsProvider>
                          <SellerModalProvider>
                            <ScrollToTop />
                            <Routes>
                              <Route element={<Layout />}>
                                <Route element={<Home />} index />
                                <Route element={<Listings />} path="listings" />
                                <Route element={<ListingDetail />} path="listings/:slug" />
                                <Route element={<Favorites />} path="favorites" />
                                <Route element={<Compare />} path="compare" />
                                <Route element={<MyVisits />} path="visits" />
                                <Route element={<Reservations />} path="reservations" />
                                <Route
                                  element={<ReservationDetail />}
                                  path="reservations/:reference"
                                />
                                <Route element={<Messages />} path="messages" />
                                <Route element={<Notifications />} path="notifications" />
                                <Route element={<AgentDashboard />} path="agent" />
                                <Route element={<Login />} path="login" />
                                <Route element={<Signup />} path="signup" />
                                <Route element={<Account />} path="account" />
                                <Route element={<NotFound />} path="*" />
                              </Route>
                            </Routes>
                          </SellerModalProvider>
                        </AgentListingsProvider>
                      </ReservationsProvider>
                    </NotificationsProvider>
                  </MessagesProvider>
                </ViewingsProvider>
              </CompareProvider>
            </FavoritesProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
