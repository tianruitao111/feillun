import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Entry from './pages/Entry'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Assets from './pages/Assets'
import CreateHub from './pages/create/Hub'
import CreateExpress from './pages/create/Express'
import CreateGuided from './pages/create/Guided'
import CreateByRef from './pages/create/ByRef'
import CreateBatch from './pages/create/Batch'
import CreateCompetitor from './pages/create/Competitor'
import CreateResult from './pages/create/Result'
import Calendar from './pages/Calendar'
import Publish from './pages/Publish'
import Insights from './pages/Insights'
import IndustryInsight from './pages/IndustryInsight'
import Subscribe from './pages/Subscribe'
import Settings from './pages/Settings'
import Terms from './pages/legal/Terms'
import Privacy from './pages/legal/Privacy'
import Refund from './pages/legal/Refund'
import Disclaimer from './pages/legal/Disclaimer'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Entry />} />
      <Route path="/home" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/refund" element={<Refund />} />
      <Route path="/disclaimer" element={<Disclaimer />} />

      <Route path="/app" element={<Layout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="assets" element={<Assets />} />
        <Route path="create" element={<CreateHub />} />
        <Route path="create/express" element={<CreateExpress />} />
        <Route path="create/guided" element={<CreateGuided />} />
        <Route path="create/batch" element={<CreateBatch />} />
        <Route path="create/by-ref" element={<CreateByRef />} />
        <Route path="create/competitor" element={<CreateCompetitor />} />
        <Route path="create/result/:noteId" element={<CreateResult />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="publish" element={<Publish />} />
        <Route path="insights" element={<Insights />} />
        <Route path="industry-insight" element={<IndustryInsight />} />
        <Route path="subscribe" element={<Subscribe />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
