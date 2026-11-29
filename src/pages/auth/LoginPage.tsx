import {
  DemoAccessSection,
  LoginForm,
  SecurityHeroPanel,
} from '../../components/auth';

export function LoginPage() {
  return (
    <div className="space-y-8">
      {/* Split-screen Enterprise Authentication Card */}
      <div className="grid overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SecurityHeroPanel />
        </div>
        <div className="lg:col-span-7">
          <LoginForm />
        </div>
      </div>

      {/* Quick Demo Access Section */}
      <DemoAccessSection />
    </div>
  );
}
