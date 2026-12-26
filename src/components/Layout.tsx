import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { shouldHideTabBar } from '../lib/mobileShell';
import { CompareTray } from './CompareTray';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { MobileAppHeader } from './mobile/MobileAppHeader';
import { MobileTabBar } from './mobile/MobileTabBar';

export function Layout() {
  const { pathname, search } = useLocation();
  const hideTabBar = shouldHideTabBar(pathname, search);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-on-surface">
      <Navbar />
      <MobileAppHeader />
      <main
        className={cn(
 'flex-1',
          !hideTabBar &&
            'pb-[calc(var(--mobile-dock-clearance)+env(safe-area-inset-bottom))] lg:pb-0',
        )}
        id="main-content"
      >
        <Outlet />
      </main>
      <Footer />
      <CompareTray />
      {!hideTabBar && <MobileTabBar />}
    </div>
  );
}
