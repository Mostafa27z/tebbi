@extends('errors.layout')

@section('title', '500 - خطأ في الخادم')
@section('code', '500')
@section('badge', 'رمز الخطأ 500 • خطأ غير متوقع في الخادم')
@section('badge-class', 'badge-red')
@section('message', 'حدث خطأ غير متوقع في معالجة طلبك')
@section('description', 'نعتذر عن هذا الخلل، واجه نظام الخادم مشكلة تقنية غير متوقعة أثناء معالجة البيانات، وتم تقييد الحادثة لفحصها فوراً.')
