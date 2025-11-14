#!/usr/bin/env python3
"""
Test script to verify the backend logging system
"""

import requests
import time
import json

def test_backend_logging():
    """Test the backend and show logging output"""
    base_url = "http://localhost:8000"
    
    print("🔍 Testing Backend Logging System")
    print("=" * 50)
    
    # Test endpoints to generate logs
    endpoints = [
        ("/", "GET", "Root endpoint"),
        ("/health", "GET", "Health check"),
        ("/api/products", "GET", "Products list"),
        ("/api/admin/dashboard", "GET", "Admin dashboard"),
        ("/docs", "GET", "API documentation"),
    ]
    
    for endpoint, method, description in endpoints:
        try:
            print(f"\n📡 Testing: {description}")
            print(f"   {method} {endpoint}")
            
            response = requests.get(f"{base_url}{endpoint}", timeout=5)
            
            print(f"   ✅ Status: {response.status_code}")
            if response.status_code == 200:
                try:
                    data = response.json()
                    print(f"   📊 Response: {json.dumps(data, indent=2)[:100]}...")
                except:
                    print(f"   📄 Response: {response.text[:100]}...")
            else:
                print(f"   ❌ Error: {response.text[:100]}...")
                
        except requests.exceptions.RequestException as e:
            print(f"   ❌ Connection Error: {e}")
        
        time.sleep(1)  # Small delay between requests
    
    print("\n" + "=" * 50)
    print("🎯 Logging Test Complete!")
    print("\n📋 What to check in the backend logs:")
    print("   • Request/Response logging")
    print("   • Database operation logging") 
    print("   • Business logic logging")
    print("   • Error logging (if any)")
    print("   • Performance metrics")
    
    print(f"\n🌐 Backend URL: {base_url}")
    print("📚 API Docs: http://localhost:8000/docs")

if __name__ == "__main__":
    test_backend_logging()
