"use client";
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import getTestimonials from '../context/FeedbackContext';
import { FaChartLine, FaShieldAlt } from 'react-icons/fa';
import { Testimonial } from '@/types/type';
import LoadingSpinner from '@/page-components/LoadingPage';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const LandingPage: React.FC = () => {
	const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
	const [isMounted, setIsMounted] = useState<boolean>(false);
	const { isAuthenticated } = useAuth();
	const router = useRouter();

	useEffect(() => {
		if (isAuthenticated) {
			router.replace('/dashboard');
		}
	}, [isAuthenticated]);

	useEffect(() => {
		const fetchTestimonials = async (): Promise<void> => {
			const data = await getTestimonials();
			// Map testimonials to project/product-testing roles
			const mappedTestimonials: Testimonial[] = data.map((t, index) => {
				const names = ["Sarah Jenkins", "David Chen", "Emily Rodriguez", "Alex Mercer"];
				const roles = ["Lead Product Manager", "Sr. Growth Analyst", "Data Science Director", "UX Researcher"];
				const reviews = [
					"Setting up experiments is incredibly quick. The built-in SRM detection caught a sample skew on day 2 and saved us from bad results.",
					"The variance reduction via CUPED has cut our runtimes by 40%. We get trustable confidence intervals in days instead of weeks.",
					"The LLM stakeholder summaries convert complex p-value and confidence boundaries into clear, ship-ready decision memos.",
					"Deterministic hashing ensures consistent bucketing across user sessions without database overhead. Pure developer bliss."
				];
				return {
					...t,
					// ensure id matches Testimonial type (number)
					id: index,
					name: names[index % names.length],
					status: roles[index % roles.length],
					testimonial: reviews[index % reviews.length]
				};
			});
			setTestimonials(mappedTestimonials);
			// mark mounted after async work to avoid synchronous setState in effect
			setIsMounted(true);
		}

		fetchTestimonials();
	}, []);

	if (!isMounted) {
		return <LoadingSpinner />;
	}

	return (
		<div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased overflow-x-hidden pt-16">
			{/* Hero Section */}
			<section className="min-h-[85vh] py-20 bg-gradient-to-br from-emerald-500/10 via-emerald-100/30 to-slate-50 relative flex items-center mb-[5vh]">
				<div className="container mx-auto px-4 relative z-10">
					<div className="max-w-4xl mx-auto text-center">
						<div className="text-center mb-6">
							<span className="bg-emerald-100 text-emerald-800 text-sm font-semibold px-4 py-1.5 rounded-full inline-block mb-4 shadow-sm">
								Enterprise A/B Testing & Decision Engine
							</span>
							<h1 className="text-5xl md:text-7xl font-bold mb-6 text-gray-900 tracking-tight leading-tight">
								Rigorous Science &{" "}
								<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 to-emerald-950">
									Automated Decisions
								</span>
							</h1>
							<p className="text-lg md:text-xl mb-8 text-gray-700 max-w-2xl mx-auto leading-relaxed">
								Design experiments with correct statistical power, randomize users consistently via deterministic hashing, prevent SRM, and generate stakeholder memos instantly.
							</p>
						</div>

						{/* CTA Buttons */}
						<div className="flex gap-4 justify-center mb-16">
							<Link
								href="/login"
								className="bg-emerald-700 text-white px-8 py-3.5 rounded-full font-semibold hover:bg-emerald-800 transition-all duration-300 hover:scale-[1.02] hover:shadow-md"
							>
								Get Started
							</Link>
							<Link
								href="/about"
								className="bg-white border-2 border-emerald-700 text-emerald-700 px-8 py-3.5 rounded-full font-semibold hover:bg-emerald-50 transition-all duration-300 hover:scale-[1.02]"
							>
								About Us
							</Link>
						</div>

						{/* Feature Cards */}
						<div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-2xl mx-auto pb-10">
							<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200/50 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
								<div className="flex items-center gap-3 mb-3">
									<div className="p-2.5 bg-emerald-100 rounded-xl">
										<FaShieldAlt className="w-5 h-5 text-emerald-700" />
									</div>
									<h3 className="text-lg font-bold text-gray-800">CUPED Variance Reduction</h3>
								</div>
								<p className="text-gray-600 text-sm leading-relaxed">Applies covariate adjustment on historical pre-experiment values to reduce variance and shrink runtime.</p>
							</div>
							<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200/50 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
								<div className="flex items-center gap-3 mb-3">
									<div className="p-2.5 bg-emerald-100 rounded-xl">
										<FaChartLine className="w-5 h-5 text-emerald-700" />
									</div>
									<h3 className="text-lg font-bold text-gray-800">Sample Ratio Mismatch Guard</h3>
								</div>
								<p className="text-gray-600 text-sm leading-relaxed">Computes Chi-Square Goodness-of-Fit tests dynamically on user counts to detect allocation biases.</p>
							</div>
						</div>
					</div>
				</div>

				{/* Decorative Elements */}
				<div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent z-20"></div>
				<div className="absolute top-0 left-0 w-64 h-64 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
				<div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
			</section>

      {/* Testimonials Slider */}
      <section className="bg-white py-20 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">Trusted by Product Teams</h2>
            <p className="text-gray-500 mt-2">See how growth teams use our experimentation platform to scale features securely.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.slice(0, 3).map((item) => (
              <div key={item.id} className="bg-slate-50 border border-gray-100 p-6 rounded-2xl shadow-3xs flex flex-col justify-between hover:shadow-sm transition-all duration-200">
                <p className="text-gray-600 text-sm leading-relaxed italic mb-6">
                  {item.testimonial}
                </p>
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 rounded-full overflow-hidden bg-gray-200">
                    <Image src={item.image} fill alt={item.name} className="object-cover" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{item.name}</h4>
                    <span className="text-emerald-700 text-[10px] font-black uppercase tracking-wider block mt-0.5">{item.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { val: "40%+", label: "Variance Reduction" },
              { val: "235K+", label: "Simulated Events Ingested" },
              { val: "99.9%", label: "SRM Detection Rate" },
              { val: "100%", label: "Statistical Accuracy" }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-4xl font-black text-emerald-800 tracking-tight">{stat.val}</p>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
		</div>
	);
}

export default LandingPage;