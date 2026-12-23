import LoginFormPage from '@/features/auth/LoginFormPage'
import { GuestOnlyRoute } from '@/features/auth/AuthGuards'
export default function LoginPage() { return <GuestOnlyRoute><LoginFormPage /></GuestOnlyRoute> }
