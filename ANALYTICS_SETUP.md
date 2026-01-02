# Vercel Analytics Setup Guide

## ✅ What We've Done

1. **Installed Required Packages**
   - `@vercel/analytics` - For basic page view and visitor tracking
   - `@vercel/speed-insights` - For performance metrics and Web Vitals

2. **Added Analytics Components to Layout**
   - Both `<Analytics />` and `<SpeedInsights />` are now in your root layout
   - They will automatically track all pages in your application

3. **Added Debug Logging**
   - Console logs on the landing page to verify tracking is happening

## 🚀 Steps to Enable Analytics on Vercel

### 1. Deploy Your Changes
```bash
git add .
git commit -m "Add Vercel Analytics and Speed Insights"
git push
```

### 2. Enable Analytics in Vercel Dashboard
1. Go to your [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your `resume-latex` project
3. Navigate to the **Analytics** tab
4. Click **Enable Analytics** if not already enabled
5. Select your plan (free tier includes 2,500 events/month)

### 3. Enable Speed Insights
1. In the same project, go to the **Speed Insights** tab
2. Click **Enable Speed Insights**
3. This provides Core Web Vitals data

## 🔍 Troubleshooting: Why You Might Not See Data

### Common Issues:

1. **Ad Blockers**
   - Many ad blockers block analytics scripts
   - Try disabling ad blockers or using an incognito window
   - Check browser console for blocked requests to `vitals.vercel-insights.com`

2. **Local Development**
   - Analytics typically doesn't track localhost visits
   - Deploy to Vercel to see real data
   - Use production URL: `https://resume-latex-c36s.vercel.app`

3. **Data Delay**
   - Analytics data can take 5-30 minutes to appear
   - Speed Insights data appears more quickly (within minutes)

4. **Browser Extensions**
   - Privacy-focused extensions may block tracking
   - Test in a clean browser profile

5. **CORS/CSP Issues**
   - Check browser console for any CORS errors
   - Ensure your Vercel deployment allows analytics domains

## 📊 Viewing Your Analytics

### Analytics Dashboard
- **Visitors**: Unique visitors to your site
- **Page Views**: Total page loads
- **Bounce Rate**: Percentage of single-page sessions
- **Duration**: Average time spent on site
- **Top Pages**: Most visited pages
- **Top Referrers**: Where your traffic comes from
- **Geography**: Visitor locations
- **Devices**: Desktop vs Mobile breakdown

### Speed Insights Dashboard
- **Core Web Vitals**: LCP, FID, CLS scores
- **Performance Score**: Overall performance rating
- **Page-by-page metrics**: Individual page performance
- **Real User Monitoring**: Actual user experience data

## 🧪 Testing Analytics Locally

Add this to any page component to verify analytics is loaded:

```typescript
useEffect(() => {
  // Check if analytics is loaded
  if (typeof window !== 'undefined') {
    // @ts-ignore
    if (window.va) {
      console.log('✅ Vercel Analytics is loaded');
    } else {
      console.log('❌ Vercel Analytics not detected');
    }
    
    // @ts-ignore
    if (window.si) {
      console.log('✅ Vercel Speed Insights is loaded');
    } else {
      console.log('❌ Vercel Speed Insights not detected');
    }
  }
}, []);
```

## 🔧 Custom Event Tracking

You can also track custom events:

```typescript
import { track } from '@vercel/analytics';

// Track button clicks
<Button onClick={() => {
  track('resume-generated', {
    template: selectedTemplate,
    method: 'form'
  });
}}>
  Generate Resume
</Button>
```

## 📱 Environment Variables (Optional)

For more control, you can add these to your `.env.local`:

```bash
# Force analytics in development
NEXT_PUBLIC_VERCEL_ENV=production

# Custom analytics endpoint (usually not needed)
NEXT_PUBLIC_VERCEL_ANALYTICS_ID=your-analytics-id
```

## 🎯 Next Steps

1. **Deploy your changes** to Vercel
2. **Wait 5-10 minutes** after deployment
3. **Visit your site** from different devices/browsers
4. **Check the Analytics tab** in Vercel Dashboard
5. **Monitor Speed Insights** for performance data

## 💡 Pro Tips

- Use different browsers/devices to generate test traffic
- Share your site link with friends to get real visitor data
- Check analytics at different times of day
- Use UTM parameters to track campaign performance
- Set up alerts for traffic spikes or performance issues

## 🆘 Still Not Working?

1. Check browser console for errors
2. Verify analytics is enabled in Vercel Dashboard
3. Ensure you're on a paid plan if exceeding free limits
4. Contact Vercel support with your project details

Remember: Analytics won't show data from localhost - you need to visit your deployed site! 