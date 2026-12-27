import { BrowserRouter,Routes,Route,Navigate } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import AdminLayout from "../layouts/AdminLayout";
import Landing from "../pages/public/LandingPage";
import About from "../pages/public/AboutPage";
import HowItWorks from "../pages/public/HowItWorksPage";
import SafetyGuidelines from "../pages/public/SafetyGuidelinesPage";
import Terms from "../pages/public/TermsPage";
import Privacy from "../pages/public/PrivacyPage";
import Login from "../pages/auth/LoginPage";
import Register from "../pages/auth/RegisterPage";
import VerifyEmail from "../pages/auth/VerifyEmailPage";
import Password from "../pages/auth/PasswordPages";
import { Venues,MapPage,Meetups,Notifications,Subscription,Settings,PrivacySettings,SafetyCenter,Profile,EditProfile } from "../pages/app/AppPages";
import Discover from "../pages/app/DiscoverPage";
import Matches from "../pages/app/MatchesPage";
import Chat from "../pages/app/ChatPage";
import { AdminLogin,AdminMfa,AdminDashboard,AdminReports,AdminVerifications,AdminVenues,AdminAdmins,AdminSettings,AdminAuditLogs } from "../pages/admin/AdminPages";
import AdminUsers from "../pages/admin/AdminUsersPage";
export default function RoutesIndex(){return <BrowserRouter><Routes>
<Route path="/" element={<Landing/>}/>
<Route path="/about" element={<About/>}/>
<Route path="/how-it-works" element={<HowItWorks/>}/>
<Route path="/safety-guidelines" element={<SafetyGuidelines/>}/>
<Route path="/terms" element={<Terms/>}/>
<Route path="/privacy" element={<Privacy/>}/>
<Route path="/login" element={<Login/>}/>
<Route path="/register" element={<Register/>}/>
<Route path="/verify-email" element={<VerifyEmail/>}/>
<Route path="/forgot-password" element={<Password mode="forgot"/>}/>
<Route path="/reset-password" element={<Password mode="reset"/>}/>
<Route path="/app" element={<AppLayout/>}>
<Route index element={<Navigate to="discover"/>}/>
<Route path="discover" element={<Discover/>}/>
<Route path="matches" element={<Matches/>}/>
<Route path="chat" element={<Chat/>}/>
<Route path="chat/:conversationId" element={<Chat/>}/>
<Route path="venues" element={<Venues/>}/>
<Route path="map" element={<MapPage/>}/>
<Route path="meetups" element={<Meetups/>}/>
<Route path="notifications" element={<Notifications/>}/>
<Route path="subscription" element={<Subscription/>}/>
<Route path="settings" element={<Settings/>}/>
<Route path="privacy" element={<PrivacySettings/>}/>
<Route path="safety" element={<SafetyCenter/>}/>
<Route path="profile" element={<Profile/>}/>
<Route path="profile/edit" element={<EditProfile/>}/></Route>
<Route path="/admin/login" element={<AdminLogin/>}/>
<Route path="/admin/mfa" element={<AdminMfa/>}/>
<Route path="/admin" element={<AdminLayout/>}>
<Route index element={<AdminDashboard/>}/>
<Route path="users" element={<AdminUsers/>}/>
<Route path="reports" element={<AdminReports/>}/>
<Route path="verifications" element={<AdminVerifications/>}/>
<Route path="venues" element={<AdminVenues/>}/>
<Route path="admins" element={<AdminAdmins/>}/>
<Route path="settings" element={<AdminSettings/>}/>
<Route path="audit-logs" element={<AdminAuditLogs/>}/></Route>
<Route path="*" element={<Navigate to="/"/>}/>
</Routes></BrowserRouter>}
