import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import useAuth from './store/useAuth'
import { useCallback } from 'react'
import Login from './pages/Login'
import Products from './pages/Products'
import ProductCreate from './pages/ProductCreate'
import ProductEdit from './pages/ProductEdit'
import Audits from './pages/Audits'
import RequireAuth from './components/RequireAuth'
import { Toaster } from './components/ui/sonner'
import { Button } from './components/ui/Button'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from './components/ui/navigation-menu'

const queryClient = new QueryClient()

export default function App() {
  const accessToken = useAuth((s) => s.accessToken)
  const logout = useAuth((s) => s.logout)
  const handleLogout = useCallback(() => {
    logout()
    window.location.href = '/login'
  }, [logout])

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen">
          {accessToken && (
            <header className="bg-white shadow sticky top-0 z-50">
              <div className="container mx-auto px-6 py-4 flex items-center justify-between">
                <div className="text-2xl font-bold text-gray-800">
                    FULLSTACK TEST
                </div>
                <div className="flex items-center gap-4">
                  <NavigationMenu viewport={false}>
                    <NavigationMenuList>
                      <NavigationMenuItem>
                        <Link to="/products" className={navigationMenuTriggerStyle()}>
                          <NavigationMenuLink>Products</NavigationMenuLink>
                        </Link>
                      </NavigationMenuItem>
                      <NavigationMenuItem>
                        <Link to="/products/new" className={navigationMenuTriggerStyle()}>
                          <NavigationMenuLink>New Product</NavigationMenuLink>
                        </Link>
                      </NavigationMenuItem>
                    </NavigationMenuList>
                  </NavigationMenu>
                  <Button 
                    onClick={handleLogout} 
                    variant="destructive"
                    size="sm"
                  >
                    Logout
                  </Button>
                </div>
              </div>
            </header>
          )}

          <main className="bg-white">
            <div className="container mx-auto px-6">
                <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/products" element={<RequireAuth><Products /></RequireAuth>} />
                <Route path="/products/new" element={<RequireAuth><ProductCreate /></RequireAuth>} />
                <Route path="/products/:uuid/edit" element={<RequireAuth><ProductEdit /></RequireAuth>} />
                <Route path="/products/:uuid/audits" element={<RequireAuth><Audits /></RequireAuth>} />
                <Route path="/" element={<RequireAuth><Products /></RequireAuth>} />
                </Routes>
            </div>
          </main>
        </div>
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
