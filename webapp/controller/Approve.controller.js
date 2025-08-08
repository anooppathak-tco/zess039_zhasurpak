sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title',
	'sap/ui/core/Item',
    'sap/ui/layout/GridData'
], function(Controller,JSONModel,Dialog,Button,
            MessageItem,MessageView,
            Bar,Title,Item,GridData) {
    "use strict";

    return Controller.extend("com.tco.zess039zhasurpak.controller.Approve", {
        onInit: function () {
            
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.getRoute("approve").attachMatched(this._onRouteMatched, this);

			this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			this._decisions = [];
            this.errorMsg = [];
			this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();
 
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl");  

			
        },
		_onRouteMatched: function(oEvt) {
			var that = this;
			var sRequestId = oEvt.getParameter("arguments").Id;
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
                    oMdl.setProperty("/FormDocsSet",oMdl.getProperty("/FormDocsSet/results"));
                    that.generateDocForm();   
                    var diffYears = that._calculateYearDifference(oData.EduBegda,oData.EduEndda);
                    that.getView().byId("txtDur").setText(diffYears);       
				},
				error: function(oErr) {
					that.oBusy.close();
				}
			});
        },
        
        onItemDecChange: function(oEvt){    
            
            var sMdl = oEvt.getSource().getModel("formMdl");       
            var sVal = oEvt.getSource().getSelectedKey();
            const parts =  oEvt.getSource().getId().split("_");
            // const pathInp = "/FormDocsSet/results/" + parts[1];
            const pathInp = "/FormDocsSet/" + parts[1];
            var sIDecPath = pathInp + "/Status" 
            var sComments = sap.ui.getCore().byId("txtArea_"+parts[1]);
            var submitBtn = this.getView().byId("idSubmitBtn");
            var rejectBtn = this.getView().byId("idRejectBtn");
            if (sVal == "30") { 
                sMdl.setProperty(sIDecPath,"30");               
                sComments.setValueState("Error");
                sComments.setValueStateText(this._oBundle.getText("entercomments"));
                this._decisions.push(true);
                submitBtn.setVisible(false);
                rejectBtn.setVisible(true);
                
            }
            else{
                sMdl.setProperty(sIDecPath,"20");  
                sComments.setValueState("None");
                sComments.setValueStateText("");
                this._decisions.pop();
                if(this._decisions.length === 0){
                    submitBtn.setVisible(true);
                    rejectBtn.setVisible(false);
                }
            }
            
        },
        handleFilePress: function(oEvt){
            var sMdl = oEvt.getSource().getModel("formMdl");  
            const parts =  oEvt.getSource().getId().split("_");
            const pathInp = "/FormDocsSet/" + parts[1];
            var oObj = sMdl.getObject(pathInp);
            var sEntityKey = "Id='" + encodeURIComponent(oObj.Id) + 
                                "',EduId='" + encodeURIComponent(oObj.EduId) +
                                "',TypeId='" + encodeURIComponent(oObj.TypeId) + "'";
            var sPath = this.getView().getModel().sServiceUrl + "/FormDocsSet(" + sEntityKey + ")/$value";
            sap.m.URLHelper.redirect(sPath,true);
        },
        generateDocForm: function(selKeyNum){
            var that = this;
            var oView = this.getView(); 
            var docUplodList = oView.byId("documentForm");
            docUplodList.destroyContent();      

            var itemArray = [];
            var formMdl = oView.getModel("formMdl");
            // itemArray = formMdl.getProperty("/FormDocsSet/results");
            itemArray = formMdl.getProperty("/FormDocsSet");
            // Display elements dynamically for upload documents
            itemArray.forEach((element,index) => {
                var statPath = "/FormDocsSet/" + index + "/Status";
                formMdl.setProperty(statPath,"20");
                var oPathComment = "formMdl>/FormDocsSet/" + index + "/Comment";
                    var oLabel = new sap.m.Label({text:element.Name});
                    var oLink = new sap.m.Link(
                        {
                            id:"fLink_" + index,
                            text:element.FileName,
                            press: this.handleFilePress.bind(this)
                        }
                    );
                   // this.fileUploadArray.push(oFileUploader);                    
                    docUplodList.addContent(oLabel);                    
                    docUplodList.addContent(oLink); 
                    if(element.AmountVisible ){
                        var amtWithCurr = element.Amount + " "+ element.Waers;
                        var oTxtAmt = new sap.m.Text({
                            id:"txtAmt_" + index,
                            layoutData: new GridData({span:"L1 M1 S1"}),
                            text:amtWithCurr,
                        });
                                
                        docUplodList.addContent(oTxtAmt);
                       // docUplodList.addContent(oTxtCurr);
                    }    
                    if( element.PointsVisible ){    
                        var elePoints = element.Points + " Points"                     
                        var oTxtPoints = new sap.m.Text({
                            id:"txtPoints" + index,
                            text:elePoints,
                            layoutData: new GridData({span:"L1 M1 S1"})
                        });
                                
                        docUplodList.addContent(oTxtPoints);
                    }   
                    var oDecisionSel = new sap.m.Select({
                        id:"sel_"+index,
                        items:[
                            new Item({key:'20',text:"Accept"}),
                            new Item({key:'30',text:"Reject"}),
                        ],
                        value:"",
                        change:that.onItemDecChange.bind(that)
                    });
                    var oTextArea =  new sap.m.TextArea({
                        id:"txtArea_"+index,
                        rows:5,
                        value:{
                            path:oPathComment
                        },
                        required:true,
                        layoutData: new GridData({span:"L4 M6 S12"}),
                        placeholder:this._oBundle.getText("entercomments")
                    });                              
                    docUplodList.addContent(oDecisionSel);
                    docUplodList.addContent(oTextArea);              
                
            });
        },
        onValidate: function(){
            var isError = false;
            if(this._decisions.length){
                var oItems = this.getView().getModel("formMdl").getProperty("/FormDocsSet");
                isError = oItems.some(item => item.Status == "30" && !item.Comment );
            }
            return isError;
        },
        onSubmitPress: function(){
            var approvalAction = "A";
            this.getView().getModel("formMdl").setProperty("/UserAction",approvalAction);
            
            var isErr = this.onValidate();
            if (isErr) {
                sap.m.MessageToast.show(this._oBundle.getText("correctErrors"));
                return;
            }
            var formData = this.getView().getModel("formMdl").getData();
			var that = this;
			that.oBusy.open();

            
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
                    if(that._decisions.length){
                        var sMessage = that._oBundle.getText("requestReturned");
                    }
                    else{
                        sMessage = that._oBundle.getText("requestApproved");
                    }
                    
                    sap.m.MessageBox.show(sMessage, {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#WorkflowTask-displayInbox"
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
		},
        _calculateYearDifference:function(oStartDate,oEndDate){
            var diffInTime = oEndDate.getTime() - oStartDate.getTime();
            var diffInYears = diffInTime/(1000 * 3600 * 24 * 365.25);
            this.getView().byId("txtDur").setValue(Math.round(diffInYears)+" years");
        }
    });
});
