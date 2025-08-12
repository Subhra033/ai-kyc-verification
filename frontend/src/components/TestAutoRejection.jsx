import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { AlertTriangle } from 'lucide-react';

const TestAutoRejection = ({ documentId }) => {
  return (
    <Card className="border-2 border-red-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="h-5 w-5" />
          TEST: Auto-Rejection Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-4">
          This is a test component to verify the auto-rejection analysis is working.
        </p>
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800">
            <strong>Document ID:</strong> {documentId}
          </p>
          <p className="text-sm text-yellow-800">
            <strong>Component Status:</strong> Rendered Successfully
          </p>
        </div>
        <Button 
          className="w-full mt-4"
          variant="outline"
          onClick={() => alert('Test component is working!')}
        >
          Test Button
        </Button>
      </CardContent>
    </Card>
  );
};

export default TestAutoRejection; 