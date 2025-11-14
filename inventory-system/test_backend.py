#!/usr/bin/env python3
"""
Simple test script to verify the backend is working correctly
"""

import sys
import os
import requests
import time

# Add the backend path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src', 'backend'))

def test_backend():
    """Test the backend API endpoints"""
    base_url = "http://localhost:8000"
    
    print("Testing Inventory Management System Backend...")
    print("=" * 50)
    
    # Test health endpoint
    try:
        response = requests.get(f"{base_url}/health", timeout=5)
        if response.status_code == 200:
            print("✅ Health check passed")
            print(f"   Response: {response.json()}")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Health check failed: {e}")
        return False
    
    # Test root endpoint
    try:
        response = requests.get(f"{base_url}/", timeout=5)
        if response.status_code == 200:
            print("✅ Root endpoint passed")
            print(f"   Response: {response.json()}")
        else:
            print(f"❌ Root endpoint failed: {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Root endpoint failed: {e}")
    
    # Test products endpoint
    try:
        response = requests.get(f"{base_url}/api/products", timeout=5)
        if response.status_code == 200:
            print("✅ Products endpoint passed")
            data = response.json()
            print(f"   Found {data.get('total', 0)} products")
        else:
            print(f"❌ Products endpoint failed: {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Products endpoint failed: {e}")
    
    # Test admin dashboard
    try:
        response = requests.get(f"{base_url}/api/admin/dashboard", timeout=5)
        if response.status_code == 200:
            print("✅ Admin dashboard passed")
            data = response.json()
            print(f"   Dashboard data: {data}")
        else:
            print(f"❌ Admin dashboard failed: {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Admin dashboard failed: {e}")
    
    print("=" * 50)
    print("Backend test completed!")
    return True

if __name__ == "__main__":
    print("Waiting for backend to start...")
    time.sleep(2)
    test_backend()
