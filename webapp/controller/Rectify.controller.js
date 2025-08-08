sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title',
    'sap/ui/layout/GridData'
], function(Controller,JSONModel,Dialog,Button,
            MessageItem,MessageView,
            Bar,Title,GridData) {
    "use strict";

    return Controller.extend("com.tco.zess039zhasurpak.controller.Rectify", {
        onInit: function () {
			this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			this._decisions = [];
            this._isErr = [];
            this.errorMsg = [];

			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.getRoute("rectify").attachMatched(this._onRouteMatched, this);
			this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();
 
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl");  
        },
        _loadData:function (sRequestId) {
            
            sRequestId = Number(sRequestId);
            var that = this;
			this.oBusy.open();
			this.getOwnerComponent().getModel().read("/FormSet('" + sRequestId + "')", {
                urlParameters: {
                    "$expand": "FormDocsSet"
                },
				success: function(oData) {
					that.oBusy.close();
                    debugger;
                    var oMdl = that.getView().getModel("formMdl");
					oMdl.setData(oData);  
                    var master = oMdl.getProperty("/FormDocsSet/results");
                    master = master.filter(function(masterItem){
                            return masterItem.Status == "30" 
                        
                    })
                    oMdl.setProperty("/FormDocsSet",master);
                    that.generateDocForm();          
				},
				error: function(oErr) {
                    debugger;
					that.oBusy.close();
				}
			});
            
            
        },
		_onRouteMatched: function(oEvt) {
			

			var sRequestId = oEvt.getParameter("arguments").Id;
            this._loadData(sRequestId);
			
        },
        
        onChangeInput: function(oEvt){
            function isNumericString(value){
                const number = parseFloat(value);
                return !isNaN(number) ;
            }
            var sVal = oEvt.getSource().getValue();
            if(!isNumericString(sVal)){
                oEvt.getSource().setValueState("Error");
                if(!this._isErr.includes(sId)){
                    this._isErr.push(sId);
                }
                return;
            }
            var sId = oEvt.getSource().getId();
            const parts =  sId.split("_");
            const pathInp = "/FormDocsSet/" + parts[1];
            var oObj = oEvt.getSource().getModel("formMdl").getObject(pathInp);
            if (oObj.ZzminCheck) {                
                if(Number(sVal) < Number(oObj.Zzmin) ){
                    oEvt.getSource().setValueState("Error");
                    if(!this._isErr.includes(sId)){
                        this._isErr.push(sId);
                    }
                    return;
                }
            }
            if (oObj.ZzmaxCheck) {                
                if(Number(sVal) > Number(oObj.Zzmax) ){
                    oEvt.getSource().setValueState("Error");                    
                    if(!this._isErr.includes(sId)){
                        this._isErr.push(sId);
                    }
                    return;
                }
                
            }
            oEvt.getSource().setValueState("None");
            var sIndex = this._isErr.indexOf(sId);
            if (sIndex > -1 ){
                this._isErr.splice(sIndex,1);
            }
        },
        onChangeAmt: function(oEvt){
            oEvt.getSource().setValueState("None");
        },
        onChangeFile: function(oEvt){
            oEvt.getSource().setValueState("None");
            var sId = oEvt.getSource().getId();
            const parts =  sId.split("_");
            const pathInp = "/" + parts[1];
            var oFileUploader = oEvt.getSource()
            var oMdl = oFileUploader.getModel("formMdl");
            var fileNamePath = "/FormDocsSet"+pathInp+"/FileName";
            var fileTypePath = "/FormDocsSet"+pathInp+"/FileType"; 
            var filePath = oFileUploader.getValue();
            var fileType = filePath.split('.').pop().toLowerCase();
            oMdl.setProperty(fileNamePath,filePath);
            oMdl.setProperty(fileTypePath,fileType);
        },
        
        generateDocForm: function(){
            var that = this;
            var oView = this.getView(); 
            var docUplodList = oView.byId("documentForm");
            docUplodList.destroyContent();      

            this.fileUploadArray = [];
            var itemArray = [];            
            var formMdl = oView.getModel("formMdl");
            itemArray = formMdl.getProperty("/FormDocsSet");
            // Display elements dynamically for upload documents
            itemArray.forEach((element,index) => {
                    // itemArray.push({});
                    var oLabel = new sap.m.Label({text:element.Name});
                    var oFileUploader = new sap.ui.unified.FileUploader(
                        {
                            id:"fUploader_" + index,
                            name:element.TypeId,
                            uploadUrl: "/sap/opu/odata/sap/ZESS039_ZHASURPAQ_SRV/FormDocsSet"
                        }
                    );
                    this.fileUploadArray.push(oFileUploader);                    
                    docUplodList.addContent(oLabel);                    
                    docUplodList.addContent(oFileUploader); 
                    if(element.AmountVisible ){
                        placeholderText = "Amount" ;
                        var oPathAmt = "formMdl>/FormDocsSet/" + index + "/Amount";
                        var oInputAmt = new sap.m.Input({
                            id:"inpAmt_" + index,
                            value:{
                                path:oPathAmt
                            },
                            change:that.onChangeAmt.bind(that),                           
                            placeholder: placeholderText
                        });
                        placeholderText = "Currency" ;
                        var oPathCurr = "formMdl>/FormDocsSet/" + index + "/Waers";
                        var oInputCurr = new sap.m.Input({
                            id:"inpCurr_" + index,
                            value:{
                                path:oPathCurr
                            },
                            change:that.onChangeAmt.bind(that),                            
                            placeholder: placeholderText
                        });
                                
                        docUplodList.addContent(oInputAmt);
                        docUplodList.addContent(oInputCurr);
                    }    
                    if( element.PointsVisible ){
                        var oPath = "formMdl>/FormDocsSet/" + index + "/Points";
                        if (element.ZzmaxCheck) {
                            var placeholderText = "Points between"+element.Zzmin+"-"+element.Zzmax ;                            
                        } else {
                            var placeholderText = "Points greater than"+element.Zzmin ;                            
                        }
                        var oInput = new sap.m.Input({
                            id:"inp_" + index,
                            value:{
                                path:oPath
                            },
                            
                            placeholder: placeholderText,
                            tooltip:placeholderText,
                            change:that.onChangeInput.bind(this)
                        });
                                
                        docUplodList.addContent(oInput);
                    }   
                    
                    var oTextArea =  new sap.m.TextArea({
                        id:"txtArea_"+index,
                        rows:5,
                        value:element.Comment,
                        layoutData: new GridData({span:"L4 M6 S12"}),
                        editable:false
                    });                              
                    docUplodList.addContent(oTextArea);    
            });
        },
        onUploadAllFile: function(docId){
            var id = docId;            

            this.fileUploadArray.forEach(oFileUploaderObj => {
                oFileUploaderObj.removeAllHeaderParameters();
                // Header Token
                var oCustomerHeaderToken = new sap.ui.unified.FileUploaderParameter({
                    name: "x-csrf-token",
                    value: this.getView().getModel().getSecurityToken()
                });

                oFileUploaderObj.addHeaderParameter(oCustomerHeaderToken);
                oFileUploaderObj.setSendXHR(true);

                var slugValue = id+ "|" + oFileUploaderObj.getValue() + "|" + oFileUploaderObj.getName(); 
                slugValue = encodeURIComponent(slugValue);
                var oCustomerHeaderSlug = new sap.ui.unified.FileUploaderParameter({
                    name: "slug",
                    value: slugValue
                });                        
                oFileUploaderObj.addHeaderParameter(oCustomerHeaderSlug);
                oFileUploaderObj.upload();
            });

        },
        validateDocs: function(){
            var oView = this.getView();
            var isErr = false;
            var index = 0;
            var sId = 0;
            var oFileArray = this.fileUploadArray;
            oFileArray.forEach((element) => {   
                sId = element.getId();
                const parts =  sId.split("_");
                index = parts[1];             
                var oAmt = sap.ui.getCore().byId("inpAmt_"+index);
                var oCurr = sap.ui.getCore().byId("inpCurr_"+index);
                var oPoints = sap.ui.getCore().byId("inp_"+index);

                if(!element.getValue()){
                    element.setValueState("Error");
                    isErr = true;
                }
                if(oAmt && oAmt.getValue().length == 0 ){
                    oAmt.setValueState("Error");
                    isErr = true;
                }
                if(oCurr && oCurr.getValue().length == 0 ){
                    oCurr.setValueState("Error");
                    isErr = true;
                }
                if(oPoints && oPoints.getValue().length == 0 ){
                    oPoints.setValueState("Error");
                    isErr = true;
                }
            });
            return isErr;
        },
		onValidate: function() {
            var isError = false;
            if (this._isErr.length) {
                isError = true;
            }
            if(isError == false){
                isError = this.validateDocs();
            }
            return(isError);
        },
        
        onSubmitPress: function(){           
            var isErr = this.onValidate();
            if(isErr){
                sap.m.MessageToast.show(this._oBundle.getText("correctErrors"));
                return;
            }
            var approvalAction = "R";
            this.getView().getModel("formMdl").setProperty("/UserAction",approvalAction); 
            var formData = this.getView().getModel("formMdl").getData();
			var that = this;
			that.oBusy.open();

            
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
                    sap.m.MessageToast.show("Request approved successfully");
                    that.onUploadAllFile(oData.Id);
                    sap.m.MessageBox.show(that._oBundle.getText("submitSuccess", oData.Id), {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#Shell-home"
                                    }
                                });
                            }
                        }
                    });
					// everything is OK 
				},
				error: function(err) {
                    debugger;
					// some error occuerd 
					var errText = JSON.parse(err.responseText).error.message.value;
					
					that.errorMsg.push({"type":"Error","title":errText});
					that.oBusy.close();
					that.displayErrMsg();
				},
				async: true, // execute async request to not stuck the main thread
				urlParameters: {} // send URL parameters if required 
			});
        },
        
		displayErrMsg: function(oEvt){
			var that = this;
				var oMessageTemplate = new MessageItem({
				type: '{type}',
				title: '{title}',
				description: '{description}',
				subtitle: '{subtitle}'
			});
			

			var oModel = new JSONModel();

			oModel.setData(this.errorMsg);

			this.oMessageView = new MessageView({
				showDetailsPageHeader: false,
				
				items: {
					path: "/",
					template: oMessageTemplate
				}
			});




			this.oMessageView.setModel(oModel);
			this.oDialog = new Dialog({
				resizable: true,
				content: this.oMessageView,
				state: 'Error',
				beginButton: new Button({
					press: function () {
						this.getParent().close();
						that.errorMsg = [];
					},
					text: this._oBundle.getText("Close")
				}),
				customHeader: new Bar({
					contentMiddle: [
						new Title({
							text: this._oBundle.getText("Error")
						})
					]
				}),
				contentHeight: "30%",
				contentWidth: "30%",
				verticalScrolling: false
			});
			
			this.oDialog.open();
		}
    });
});
