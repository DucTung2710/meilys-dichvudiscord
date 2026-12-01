import { useLocation } from "react-router-dom"

export function RouteFade({ children }: { children: React.ReactNode }) {
    const location = useLocation()
    return (
        <div
            key={location.pathname}
            className="animate-in duration-200 ease-out fade-in"
        >
            {children}
        </div>
    )
}
