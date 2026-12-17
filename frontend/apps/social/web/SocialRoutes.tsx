import { Navigate, Route, Routes } from 'react-router-dom';
import { SocialProvider } from './store';
import { Home } from './screens/Home';
import { AuditScreen } from './screens/Audit';
import { BrandKit } from './screens/BrandKit';
import { PlanScreen } from './screens/Plan';
import { Studio } from './screens/Studio';
import { CalendarScreen } from './screens/Calendar';
import { AutoReplies } from './screens/AutoReplies';
import { Analytics } from './screens/Analytics';
import { Accounts } from './screens/Accounts';

/** Social's addresses, under /apps/social, in the order the work is done. */
export default function SocialRoutes() {
  return (
    <SocialProvider>
      <Routes>
        <Route index element={<Home />} />
        <Route path="audit" element={<AuditScreen />} />
        <Route path="brand" element={<BrandKit />} />
        <Route path="plan" element={<PlanScreen />} />
        <Route path="studio" element={<Studio />} />
        <Route path="calendar" element={<CalendarScreen />} />
        <Route path="replies" element={<AutoReplies />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="*" element={<Navigate to="." replace />} />
      </Routes>
    </SocialProvider>
  );
}
