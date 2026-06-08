'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'

interface AuthGuardProps {
  children: React.ReactNode
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuth = () => {
      const token = document.cookie.split(';').find(cookie => 
        cookie.trim().startsWith('token=')
      )
      
      console.log('AuthGuard check - pathname:', pathname, 'has token:', !!token)
      console.log('All cookies:', document.cookie)
      
      // If not authenticated and not on auth page, redirect to auth
      if (!token && pathname !== '/auth') {
        console.log('Redirecting to auth - no token found')
        router.push('/auth')
        return
      }
      
      // If authenticated and on auth page, redirect to dashboard
      if (token && pathname === '/auth') {
        console.log('Redirecting to dashboard - token found on auth page')
        // Use window.location for immediate redirect
        window.location.href = '/'
        return
      }
      
      setIsAuthenticated(true)
      setIsLoading(false)
    }
    
    // Add a longer delay to ensure cookies are properly set
    const timer = setTimeout(() => {
      checkAuth()
    }, 500)
    
    return () => clearTimeout(timer)
  }, [router, pathname])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // If on auth page and not authenticated, show children (auth form)
  // If on auth page and authenticated, will redirect above
  // If on other pages and authenticated, show children
  // If on other pages and not authenticated, will redirect above
  return <>{children}</>
}
