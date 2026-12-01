import { Suspense, lazy, useEffect } from "react"
import type { JSX } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { CfRejectDialog } from "@/components/cf-reject-dialog"
import { CloudflareGate } from "@/components/security/cloudflare-gate"
import { CommandPalette } from "@/components/command-palette"
import { FeaturePlaceholder } from "@/components/feature-placeholder"
import { LoadingSpinner } from "@/components/loading-spinner"
import { ProtectedRoute } from "@/components/protected-route"
import { RouteFade } from "@/components/route-fade"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/lib/auth/context"
import { UnsavedGuardProvider } from "@/lib/unsaved-guard"
import { AccountScopeLayout, GroupScopeLayout } from "@/components/scope-layout"
import DashboardLayout from "@/components/DashboardLayout"

const AccountOverviewPage = lazy(() => import("@/routes/account-overview"))
const LandingPage = lazy(() => import("@/routes/landing"))
const LoginPage = lazy(() => import("@/routes/login"))
const OAuthCallbackPage = lazy(() => import("@/routes/oauth-callback"))
const PricingPage = lazy(() => import("@/routes/pricing"))
const WalletPage = lazy(() => import("@/routes/wallet"))
const RegisterCallbackPage = lazy(() => import("@/routes/register-callback"))
const PrivacyPage = lazy(() => import("@/routes/privacy"))
const AssetsPage = lazy(() => import("@/routes/assets"))
const RichPresencePage = lazy(() => import("@/routes/presence-rich"))
const TemplatesPage = lazy(() => import("@/routes/presence-templates"))
const SelectPage = lazy(() => import("@/routes/select"))
const GroupPage = lazy(() => import("@/routes/group"))
const VoiceCampingPage = lazy(() => import("@/routes/voice-camping"))
const AutoQuestPage = lazy(() => import("@/routes/auto-quest"))
const TermsPage = lazy(() => import("@/routes/terms"))
const AdminPage = lazy(() => import("@/routes/admin"))
import {
    SuperUtilsApiPage,
    SuperUtilsBadgesPage,
    SuperUtilsChatPage,
    SuperUtilsStreamPage,
} from "@/routes/superutils-modules"

function RouteFallback() {
    return (
        <div className="flex min-h-[45vh] w-full items-center justify-center">
            <LoadingSpinner size={36} />
        </div>
    )
}

const SUPPORT_INVITE_URL = "https://discord.gg/rennii"

function ExternalRedirect({ to }: { to: string }) {
    useEffect(() => {
        const lower = to.toLowerCase()
        if (!lower.startsWith("http://") && !lower.startsWith("https://"))
            return
        window.location.replace(to)
    }, [to])
    return (
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
            Redirecting…
        </div>
    )
}

type FeatureRoute = {
    path: string
    title: string
    description: string
    element?: JSX.Element
    /** When true, use the placeholder even if an `element` exists — for group
     *  scope where the feature isn't built yet (e.g. Auto Quest). */
    groupSoon?: boolean
}

// Feature routes shared by both account and group scope layouts. Paths are
// relative to the scope base (`/account/:id` or `/group/:id`).
const featureRoutes: FeatureRoute[] = [
    {
        path: "presence/rich-presence",
        title: "Rich Presence",
        description: "Create dynamic and engaging rich presence displays.",
        element: <RichPresencePage />,
    },
    {
        path: "presence/templates",
        title: "Templates",
        description: "Choose from a collection of rich presence presets.",
        element: <TemplatesPage />,
    },
    {
        path: "assets",
        title: "Assets",
        description:
            "Upload and manage your own image assets, hosted on our CDN.",
        element: <AssetsPage />,
    },
    {
        path: "voice/voice-camping",
        title: "Voice Camping",
        description:
            "Park your account in a voice channel to maintain presence.",
        element: <VoiceCampingPage />,
    },
    {
        path: "voice/play-media",
        title: "Play Media (Camera)",
        description: "Stream media files through your camera input.",
    },
    {
        path: "voice/send-voice",
        title: "Send Voice",
        description: "Broadcast prerecorded audio into a voice channel.",
    },
    {
        path: "responsive/autoresponder",
        title: "Autoresponder",
        description:
            "Reply to messages automatically based on keyword triggers.",
    },
    {
        path: "responsive/custom-commands",
        title: "Custom Commands",
        description: "Define slash-style commands that fire your own actions.",
    },
    {
        path: "miscellaneous/auto-quest",
        title: "Auto Quest",
        description: "Auto-claim Discord quest rewards as they unlock.",
        element: <AutoQuestPage />,
        // Group auto-quest isn't built yet — coming soon.
        groupSoon: true,
    },
    {
        path: "superutils/badges",
        title: "Badges",
        description: "Kích hoạt huy hiệu Playtime 5000+ giờ và Variety 100+ game.",
        element: <SuperUtilsBadgesPage />,
    },
    {
        path: "superutils/stream",
        title: "Video Stream",
        description: "Phát video trực tiếp vào kênh Voice Discord.",
        element: <SuperUtilsStreamPage />,
    },
    {
        path: "superutils/chat",
        title: "Auto Chat & Reply",
        description: "Tự động gửi tin nhắn và phản hồi mention.",
        element: <SuperUtilsChatPage />,
    },
    {
        path: "superutils/api",
        title: "Placeholder API",
        description: "Thư viện biến động cho Rich Presence và Custom Status.",
        element: <SuperUtilsApiPage />,
    },
]

function featureElement(r: FeatureRoute, forGroup: boolean): JSX.Element {
    const usePlaceholder = (forGroup && r.groupSoon) || !r.element
    return (
        <RouteFade>
            {usePlaceholder ? (
                <FeaturePlaceholder title={r.title} description={r.description} />
            ) : (
                r.element!
            )}
        </RouteFade>
    )
}

export function App() {
    return (
        <BrowserRouter>
            <UnsavedGuardProvider>
            <AuthProvider>
                <TooltipProvider>
                    <Toaster position="bottom-right" />
                    <CommandPalette />
                    <CfRejectDialog />
                    <CloudflareGate />
                    <Suspense fallback={<RouteFallback />}>
                    <Routes>
                        <Route
                            path="/"
                            element={
                                <RouteFade>
                                    <LandingPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/login"
                            element={
                                <RouteFade>
                                    <LoginPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/auth/callback"
                            element={
                                <RouteFade>
                                    <OAuthCallbackPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/register/callback"
                            element={
                                <RouteFade>
                                    <RegisterCallbackPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/terms"
                            element={
                                <RouteFade>
                                    <TermsPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/pricing"
                            element={
                                <RouteFade>
                                    <PricingPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/privacy"
                            element={
                                <RouteFade>
                                    <PrivacyPage />
                                </RouteFade>
                            }
                        />
                        <Route
                            path="/support"
                            element={
                                <ExternalRedirect to={SUPPORT_INVITE_URL} />
                            }
                        />
                        <Route element={<ProtectedRoute />}>
                            <Route
                                path="/wallet"
                                element={
                                    <RouteFade>
                                        <WalletPage />
                                    </RouteFade>
                                }
                            />
                            <Route
                                path="/select"
                                element={
                                    <RouteFade>
                                        <SelectPage />
                                    </RouteFade>
                                }
                            />
                            <Route element={<DashboardLayout />}>
                                <Route
                                    path="/admin"
                                    element={
                                        <RouteFade>
                                            <AdminPage />
                                        </RouteFade>
                                    }
                                />
                            </Route>
                            <Route
                                path="/account/:id"
                                element={<AccountScopeLayout />}
                            >
                                <Route
                                    path="overview"
                                    element={
                                        <RouteFade>
                                            <AccountOverviewPage />
                                        </RouteFade>
                                    }
                                />
                                {featureRoutes.map((r) => (
                                    <Route
                                        key={r.path}
                                        path={r.path}
                                        element={featureElement(r, false)}
                                    />
                                ))}
                                <Route
                                    index
                                    element={<Navigate to="overview" replace />}
                                />
                            </Route>
                            <Route
                                path="/group/:id"
                                element={<GroupScopeLayout />}
                            >
                                <Route
                                    path="overview"
                                    element={
                                        <RouteFade>
                                            <GroupPage />
                                        </RouteFade>
                                    }
                                />
                                {featureRoutes.map((r) => (
                                    <Route
                                        key={r.path}
                                        path={r.path}
                                        element={featureElement(r, true)}
                                    />
                                ))}
                                <Route
                                    index
                                    element={<Navigate to="overview" replace />}
                                />
                            </Route>
                            {/* Legacy id-less paths → the picker. */}
                            <Route
                                path="/dashboard"
                                element={<Navigate to="/select" replace />}
                            />
                            <Route
                                path="/presence/*"
                                element={<Navigate to="/select" replace />}
                            />
                            <Route
                                path="/voice/*"
                                element={<Navigate to="/select" replace />}
                            />
                            <Route
                                path="/responsive/*"
                                element={<Navigate to="/select" replace />}
                            />
                            <Route
                                path="/miscellaneous/*"
                                element={<Navigate to="/select" replace />}
                            />
                            <Route
                                path="/assets"
                                element={<Navigate to="/select" replace />}
                            />
                        </Route>
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    </Suspense>
                </TooltipProvider>
            </AuthProvider>
            </UnsavedGuardProvider>
        </BrowserRouter>
    )
}

export default App
