#!/bin/bash

# LaunchPad CLI Installation Script

echo "🚀 Installing LaunchPad CLI..."

# Build the project
echo "📦 Building project..."
npm run build

# Link globally
echo "🔗 Linking globally..."
npm link

echo "✅ LaunchPad CLI installed successfully!"
echo ""
echo "🎉 You can now use: launchpad my-project"
echo ""
echo "Examples:"
echo "  launchpad my-project                    # Interactive mode"
echo "  launchpad my-project --web --billing   # With specific options"
echo "  launchpad --help                       # Show all options"